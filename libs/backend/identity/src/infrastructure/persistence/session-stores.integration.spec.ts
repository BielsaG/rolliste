import type {
  OidcStateStore,
  OidcTransaction,
  SessionRecord,
  SessionStore,
} from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Migrator } from 'kysely/migration';
import { randomBytes, randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { LoginTokens } from '../session/login-tokens';
import { TokenCipher } from '../session/token-cipher';
import { createDatabase } from './database';
import { identityMigrations } from './identity-migrations';
import { KyselyLoginAttemptStore } from './kysely-login-attempt.store';
import { KyselySessionStore } from './kysely-session.store';
import type { IdentityDatabase } from './types';

const MAX_PENDING = 5;
const TOKENS = { refreshToken: 'jeton-refresh', idToken: 'jeton-id' };

describe('Sessions et connexions en cours', () => {
  const cipher = new TokenCipher(randomBytes(32));
  const loginTokens = new LoginTokens();
  let container: StartedPostgreSqlContainer;
  let admin: Kysely<unknown>;
  let db: Kysely<IdentityDatabase>;
  let sessions: KyselySessionStore;
  let attempts: KyselyLoginAttemptStore;
  let nextTag = 1000;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:18').start();
    const pool = new Pool({ connectionString: container.getConnectionUri() });
    admin = new Kysely<unknown>({ dialect: new PostgresDialect({ pool }) });
    const { error } = await new Migrator({
      db: admin,
      provider: identityMigrations.provider,
      migrationTableSchema: identityMigrations.schema,
    }).migrateToLatest();
    if (error !== undefined) {
      throw new Error('Migrations en échec', { cause: error });
    }
    db = createDatabase(pool);
    sessions = new KyselySessionStore(db, cipher, loginTokens);
    attempts = new KyselyLoginAttemptStore(db, MAX_PENDING);
  });

  afterAll(async () => {
    await admin?.destroy();
    await container?.stop();
  });

  const createProfile = (id: string) =>
    db
      .insertInto('profile')
      .values({ id, keycloakId: id, pseudo: 'Gandalf', tag: nextTag++ })
      .onConflict((oc) => oc.column('id').doNothing())
      .execute();

  const createSession = (record: SessionRecord) =>
    loginTokens.run(() => {
      loginTokens.set(TOKENS);
      return sessions.createSession(record);
    });

  const newSession = (userId: string): SessionRecord => ({
    id: randomUUID(),
    userId,
    createdAt: new Date(),
    lastActiveAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
  });

  const newAttempt = (): OidcTransaction => ({
    state: randomUUID(),
    provider: 'keycloak',
    codeVerifier: randomUUID(),
    nonce: randomUUID(),
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
  });

  // Les tests du paquet utilisent des champs que Rolliste refuse : gardés ici en mémoire, hors SQL.
  function contractSessions(): SessionStore {
    const others = new Map<
      string,
      Pick<SessionRecord, 'mfa' | 'metadata' | 'userId'>
    >();
    const toProfileId = (userId: string) => userId.replace('user-', '');
    const restore = (record: SessionRecord): SessionRecord => ({
      ...record,
      ...others.get(record.id),
    });
    return {
      createSession: async ({ mfa, metadata, ...record }) => {
        const { id, userId } = record;
        others.set(id, {
          userId,
          ...(mfa && { mfa }),
          ...(metadata && { metadata }),
        });
        await createProfile(toProfileId(userId));
        await createSession({ ...record, userId: toProfileId(userId) });
      },
      getSession: async (id) => {
        const record = await sessions.getSession(id);
        return record && restore(record);
      },
      touchSession: (id, date) => sessions.touchSession(id, date),
      deleteSession: (id) => sessions.deleteSession(id),
      listUserSessions: async (userId) =>
        (await sessions.listUserSessions(toProfileId(userId))).map(restore),
      deleteUserSessions: (userId) =>
        sessions.deleteUserSessions(toProfileId(userId)),
    };
  }

  function contractAttempts(): OidcStateStore {
    const others = new Map<
      string,
      Pick<OidcTransaction, 'link' | 'redirectTo'>
    >();
    return {
      saveOidcState: ({ link, redirectTo, ...transaction }) => {
        others.set(transaction.state, {
          ...(link && { link }),
          ...(redirectTo && { redirectTo }),
        });
        return attempts.saveOidcState(transaction);
      },
      consumeOidcState: async (state) => {
        const transaction = await attempts.consumeOidcState(state);
        return transaction && { ...transaction, ...others.get(state) };
      },
    };
  }

  const cases = authenticationStoreContract(
    async () => {
      await sql`truncate identity.login_attempt, identity.session`.execute(
        admin,
      );
      return { sessions: contractSessions(), oidcStates: contractAttempts() };
    },
    {
      contracts: ['sessions', 'oidcStates'],
      concurrent: true,
      maxPending: MAX_PENDING,
    },
  );

  it.each(cases)('respecte le contrat du paquet – $name', async ({ run }) => {
    await expect(run()).resolves.toBeUndefined();
  });

  it('chiffre les jetons et les lie à leur session', async () => {
    const userId = randomUUID();
    await createProfile(userId);
    const { id } = newSession(userId);
    await createSession({ ...newSession(userId), id });

    const row = await db
      .selectFrom('session')
      .select(['refreshToken', 'idToken'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow();

    expect(JSON.stringify(row)).not.toContain('jeton');
    expect(cipher.decrypt(row.refreshToken, `${id}:refresh_token`)).toBe(
      TOKENS.refreshToken,
    );
    expect(cipher.decrypt(row.idToken, `${id}:id_token`)).toBe(TOKENS.idToken);
  });

  it('garde une session par appareil, et les supprime avec le profil', async () => {
    const userId = randomUUID();
    await createProfile(userId);
    await createSession(newSession(userId));
    await createSession(newSession(userId));
    expect(await sessions.listUserSessions(userId)).toHaveLength(2);

    await db.deleteFrom('profile').where('id', '=', userId).execute();

    expect(await sessions.listUserSessions(userId)).toEqual([]);
  });

  it('refuse une session en attente de double authentification', async () => {
    await expect(
      createSession({ ...newSession(randomUUID()), mfa: 'pending' }),
    ).rejects.toThrow('non gérées');
  });

  it('refuse une session créée sans les jetons de Keycloak', async () => {
    await expect(
      sessions.createSession(newSession(randomUUID())),
    ).rejects.toThrow('Aucun jeton reçu');
  });

  it('refuse une liaison de compte', async () => {
    await expect(
      attempts.saveOidcState({
        ...newAttempt(),
        link: { userId: randomUUID(), sessionId: randomUUID() },
      }),
    ).rejects.toThrow('non gérées');
  });
});
