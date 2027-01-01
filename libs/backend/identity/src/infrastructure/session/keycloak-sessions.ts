import { Logger } from '@nestjs/common';
import { setTimeout as wait } from 'node:timers/promises';
import type { KyselySessionStore } from '../persistence/kysely-session.store';
import type { KeycloakTokenClient } from './keycloak-token.client';

const CHECK_INTERVAL_MS = 15 * 60_000;
/** Au-delà, le MJ n'attend plus : l'appel à Keycloak se termine en arrière-plan. */
const MAX_WAIT_MS = 2_000;

/** Garde les sessions du site MJ en accord avec celles de Keycloak (ADR 0018). */
export class KeycloakSessions {
  private readonly logger = new Logger(KeycloakSessions.name);

  constructor(
    private readonly sessions: KyselySessionStore,
    private readonly keycloak: KeycloakTokenClient,
  ) {}

  /**
   * Vérifie le compte auprès de Keycloak, toutes les 15 minutes au plus. Une panne de Keycloak ne
   * déconnecte pas le MJ : le compte sera revérifié plus tard.
   *
   * @param checkedAt Dernière vérification, lue avec la session.
   * @returns `false` si Keycloak refuse ; la session est alors fermée.
   */
  async isActive(sessionId: string, checkedAt: Date): Promise<boolean> {
    const now = new Date();
    const dueBefore = new Date(now.getTime() - CHECK_INTERVAL_MS);
    if (checkedAt > dueBefore) {
      return true;
    }
    return Promise.race([
      this.check(sessionId, now, dueBefore).catch((error: unknown) => {
        this.logger.warn('Compte non vérifié', error);
        return true;
      }),
      wait(MAX_WAIT_MS, true, { ref: false }),
    ]);
  }

  /** Ferme la session Keycloak. Un échec est journalisé : il ne doit pas empêcher la déconnexion. */
  async close(sessionId: string): Promise<void> {
    await Promise.race([
      this.revoke(sessionId).catch((error: unknown) => {
        this.logger.warn('Session Keycloak non fermée', error);
      }),
      wait(MAX_WAIT_MS, undefined, { ref: false }),
    ]);
  }

  private async check(
    sessionId: string,
    now: Date,
    dueBefore: Date,
  ): Promise<boolean> {
    const refreshToken = await this.sessions.claimCheck(
      sessionId,
      now,
      dueBefore,
    );
    if (refreshToken === undefined) {
      // Une autre requête s'en charge.
      return true;
    }
    const renewed = await this.keycloak.refresh(refreshToken);
    if (renewed === null) {
      await this.sessions.deleteSession(sessionId);
      return false;
    }
    if (!(await this.sessions.replaceRefreshToken(sessionId, renewed))) {
      // Le MJ s'est déconnecté pendant la vérification.
      await this.keycloak.revoke(renewed);
      return false;
    }
    return true;
  }

  private async revoke(sessionId: string): Promise<void> {
    const refreshToken = await this.sessions.findRefreshToken(sessionId);
    if (refreshToken !== undefined) {
      await this.keycloak.revoke(refreshToken);
    }
  }
}
