import type { SessionRecord, SessionStore } from '@nestjs/authentication';
import type { Kysely, Selectable } from 'kysely';
import type { LoginTokens } from '../session/login-tokens';
import type { TokenCipher } from '../session/token-cipher';
import type { IdentityDatabase, SessionTable } from './types';

const COLUMNS = [
  'id',
  'profileId',
  'createdAt',
  'lastActiveAt',
  'expiresAt',
] as const;

type SessionRow = Pick<Selectable<SessionTable>, (typeof COLUMNS)[number]>;

/** Sessions du site MJ. L'utilisateur d'une session est un profil (`userId` = `profile.id`). */
export class KyselySessionStore implements SessionStore {
  constructor(
    private readonly db: Kysely<IdentityDatabase>,
    private readonly cipher: TokenCipher,
    private readonly loginTokens: LoginTokens,
  ) {}

  /** Lit aussi le joueur, pour éviter une seconde requête à chaque appel du site. */
  async getSession(id: string): Promise<SessionRecord | undefined> {
    const row = await this.db
      .selectFrom('session')
      .innerJoin('profile', 'profile.id', 'session.profileId')
      .select([
        'session.id',
        'session.profileId',
        'session.createdAt',
        'session.lastActiveAt',
        'session.expiresAt',
        'profile.keycloakId',
        'profile.pseudo',
      ])
      .where('session.id', '=', id)
      .executeTakeFirst();
    if (row === undefined) {
      return undefined;
    }
    const { keycloakId, pseudo, ...session } = row;
    return { ...toRecord(session), extra: { player: { keycloakId, pseudo } } };
  }

  /**
   * Enregistre la session avec les jetons de la connexion en cours, et supprime les sessions expirées.
   *
   * @throws Error pour une session à double authentification ou avec métadonnées : elles ne sont pas
   * enregistrées, et les ignorer ouvrirait une session incomplète.
   */
  async createSession(record: SessionRecord): Promise<void> {
    const { id, userId, createdAt, lastActiveAt, expiresAt } = record;
    if (record.mfa !== undefined || record.metadata !== undefined) {
      throw new Error('Double authentification et métadonnées non gérées');
    }
    const { refreshToken, idToken } = this.loginTokens.get();
    await this.db
      .insertInto('session')
      .values({
        id,
        profileId: userId,
        refreshToken: this.cipher.encrypt(refreshToken, `${id}:refresh_token`),
        idToken: this.cipher.encrypt(idToken, `${id}:id_token`),
        createdAt,
        lastActiveAt,
        expiresAt,
      })
      .execute();
    await this.db
      .deleteFrom('session')
      .where('expiresAt', '<=', createdAt)
      .execute();
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.db
      .updateTable('session')
      .set({ lastActiveAt })
      .where('id', '=', id)
      .where('lastActiveAt', '<', lastActiveAt)
      .execute();
  }

  async deleteSession(id: string): Promise<boolean> {
    const { numDeletedRows } = await this.db
      .deleteFrom('session')
      .where('id', '=', id)
      .executeTakeFirst();
    return numDeletedRows > 0n;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.db
      .selectFrom('session')
      .select(COLUMNS)
      .where('profileId', '=', userId)
      .execute();
    return rows.map(toRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.db
      .deleteFrom('session')
      .where('profileId', '=', userId)
      .execute();
  }
}

function toRecord({ profileId, ...row }: SessionRow): SessionRecord {
  return { ...row, userId: profileId };
}
