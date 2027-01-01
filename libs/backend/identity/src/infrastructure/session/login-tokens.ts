import { AsyncLocalStorage } from 'node:async_hooks';

/** Jetons de Keycloak gardés avec la session du MJ. */
export interface KeycloakTokens {
  readonly refreshToken: string;
  readonly idToken: string;
}

/**
 * Transmet les jetons d'une connexion à la session créée juste après, sans les mêler à ceux d'une
 * connexion simultanée. Ne pas les mettre dans les métadonnées de session : elles sont recopiées dans
 * les événements de connexion (ADR 0018).
 */
export class LoginTokens {
  private readonly storage = new AsyncLocalStorage<{
    tokens?: KeycloakTokens;
  }>();

  /** Ouvre le contexte d'une connexion, le temps de `login`. */
  run<T>(login: () => T): T {
    return this.storage.run({}, login);
  }

  /** @throws Error hors d'une connexion. */
  set(tokens: KeycloakTokens): void {
    const login = this.storage.getStore();
    if (login === undefined) {
      throw new Error('Aucune connexion en cours');
    }
    login.tokens = tokens;
  }

  /** @throws Error si aucun jeton n'a été reçu pendant la connexion en cours. */
  get(): KeycloakTokens {
    const tokens = this.storage.getStore()?.tokens;
    if (tokens === undefined) {
      throw new Error('Aucun jeton reçu pour cette connexion');
    }
    return tokens;
  }
}
