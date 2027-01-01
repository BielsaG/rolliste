import type { OidcStateStore, OidcTransaction } from '@nestjs/authentication';
import type { Kysely } from 'kysely';
import type { IdentityDatabase } from './types';

/** Tout le monde peut commencer une connexion : au-delà, les plus anciennes sont supprimées. */
const MAX_PENDING = 10_000;

/** Connexions commencées, en attente du retour de Keycloak. */
export class KyselyLoginAttemptStore implements OidcStateStore {
  constructor(
    private readonly db: Kysely<IdentityDatabase>,
    private readonly maxPending = MAX_PENDING,
  ) {}

  /**
   * Enregistre la connexion, et supprime celles qui ont expiré ou dépassent la limite.
   *
   * @throws Error pour une liaison de compte ou une page de retour : elles ne sont pas enregistrées.
   */
  async saveOidcState(transaction: OidcTransaction): Promise<void> {
    const { state, provider, codeVerifier, nonce, createdAt, expiresAt } =
      transaction;
    if (
      transaction.link !== undefined ||
      transaction.redirectTo !== undefined
    ) {
      throw new Error('Liaison de compte et page de retour non gérées');
    }
    await this.db
      .insertInto('loginAttempt')
      .values({ state, provider, codeVerifier, nonce, createdAt, expiresAt })
      .execute();
    await this.db
      .deleteFrom('loginAttempt')
      .where((eb) =>
        eb.or([
          eb('expiresAt', '<=', createdAt),
          eb(
            'state',
            'in',
            eb
              .selectFrom('loginAttempt')
              .select('state')
              .orderBy('expiresAt', 'desc')
              .offset(this.maxPending),
          ),
        ]),
      )
      .execute();
  }

  /** Lit et supprime en une seule requête : un retour de Keycloak ne sert qu'une fois. */
  async consumeOidcState(state: string): Promise<OidcTransaction | undefined> {
    const row = await this.db
      .deleteFrom('loginAttempt')
      .where('state', '=', state)
      .returningAll()
      .executeTakeFirst();
    if (row === undefined) {
      return undefined;
    }
    const { nonce, ...transaction } = row;
    return nonce === null ? transaction : { ...transaction, nonce };
  }
}
