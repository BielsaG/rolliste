import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Transmet le jeton de renouvellement d'une connexion à la session créée juste après, sans le mêler à
 * celui d'une connexion simultanée. Ne pas le mettre dans les métadonnées de session : elles sont
 * recopiées dans les événements de connexion (ADR 0018).
 */
export class LoginTokens {
  private readonly storage = new AsyncLocalStorage<{
    refreshToken?: string;
  }>();

  /** Ouvre le contexte d'une connexion, le temps de `login`. */
  run<T>(login: () => T): T {
    return this.storage.run({}, login);
  }

  /** @throws Error hors d'une connexion. */
  set(refreshToken: string): void {
    const login = this.storage.getStore();
    if (login === undefined) {
      throw new Error('Aucune connexion en cours');
    }
    login.refreshToken = refreshToken;
  }

  /** @throws Error si aucun jeton n'a été reçu pendant la connexion en cours. */
  get(): string {
    const refreshToken = this.storage.getStore()?.refreshToken;
    if (refreshToken === undefined) {
      throw new Error('Aucun jeton reçu pour cette connexion');
    }
    return refreshToken;
  }
}
