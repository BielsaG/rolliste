import type { TokenResponse } from 'expo-auth-session';
import type { Tokens } from './token-storage/token-storage';

export const CLIENT_ID = 'rolliste-mobile';

/**
 * Convertit la réponse de Keycloak en jetons à enregistrer.
 * @throws Error si le jeton de rafraîchissement est absent.
 */
export function toTokens(response: TokenResponse): Tokens {
  const { accessToken, refreshToken, issuedAt, expiresIn } = response;
  if (!refreshToken) {
    throw new Error('Jeton de rafraîchissement absent');
  }
  const expiresAt = (issuedAt + (expiresIn ?? 0)) * 1000;
  return { accessToken, refreshToken, expiresAt };
}
