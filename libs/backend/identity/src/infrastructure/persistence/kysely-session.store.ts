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
        'session.checkedAt',
        'profile.keycloakId',
        'profile.pseudo',
      ])
      .where('session.id', '=', id)
      .executeTakeFirst();
    if (row === undefined) {
      return undefined;
    }
    const { keycloakId, pseudo, checkedAt, ...session } = row;
    return {
      ...toRecord(session),
      extra: { player: { keycloakId, pseudo }, checkedAt },
    };
  }

  /**
   * Enregistre la session avec le jeton de la connexion en cours, et supprime les sessions expirées.
   *
   * @throws Error pour une session à double authentification ou avec métadonnées : elles ne sont pas
   * enregistrées, et les ignorer ouvrirait une session incomplète.
   */
  async createSession(record: SessionRecord): Promise<void> {
    const { id, userId, createdAt, lastActiveAt, expiresAt } = record;
    if (record.mfa !== undefined || record.metadata !== undefined) {
      throw new Error('Double authentification et métadonnées non gérées');
    }
    await this.db
      .insertInto('session')
      .values({
        id,
        profileId: userId,
        refreshToken: this.encrypt(id, this.loginTokens.get()),
        createdAt,
        lastActiveAt,
        // Keycloak vient d'authentifier le MJ.
        checkedAt: createdAt,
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

  /**
   * Réserve la vérification du compte à une seule requête, même si plusieurs arrivent ensemble :
   * Keycloak n'accepte chaque jeton de renouvellement qu'une fois.
   *
   * @param dueBefore Une session vérifiée après cette date n'est pas à revérifier.
   * @returns Le jeton à renouveler, ou `undefined` si la vérification est faite ou en cours.
   */
  async claimCheck(
    id: string,
    now: Date,
    dueBefore: Date,
  ): Promise<string | undefined> {
    const row = await this.db
      .updateTable('session')
      .set({ checkedAt: now })
      .where('id', '=', id)
      .where('checkedAt', '<=', dueBefore)
      .returning('refreshToken')
      .executeTakeFirst();
    return row && this.decrypt(id, row.refreshToken);
  }

  async findRefreshToken(id: string): Promise<string | undefined> {
    const row = await this.db
      .selectFrom('session')
      .select('refreshToken')
      .where('id', '=', id)
      .executeTakeFirst();
    return row && this.decrypt(id, row.refreshToken);
  }

  /** @returns `false` si la session a été fermée entre-temps. */
  async replaceRefreshToken(
    id: string,
    refreshToken: string,
  ): Promise<boolean> {
    const { numUpdatedRows } = await this.db
      .updateTable('session')
      .set({ refreshToken: this.encrypt(id, refreshToken) })
      .where('id', '=', id)
      .executeTakeFirst();
    return numUpdatedRows > 0n;
  }

  private encrypt(id: string, refreshToken: string): string {
    return this.cipher.encrypt(refreshToken, `${id}:refresh_token`);
  }

  private decrypt(id: string, value: string): string {
    return this.cipher.decrypt(value, `${id}:refresh_token`);
  }
}

function toRecord({ profileId, ...row }: SessionRow): SessionRecord {
  return { ...row, userId: profileId };
}
