import {
  fetchDiscoveryAsync,
  refreshAsync,
  TokenError,
} from 'expo-auth-session';
import { env } from '@/config/env';
import { CLIENT_ID, toTokens } from '../keycloak';
import {
  deleteTokens,
  readTokens,
  saveTokens,
} from '../token-storage/token-storage';

// Marge : renouvelle un peu avant l'expiration, le temps que la requête arrive.
const EXPIRY_MARGIN_MS = 30_000;

let pendingToken: Promise<string | null> | null = null;

/**
 * Donne un jeton d'accès valable, en le renouvelant si besoin.
 * @returns null si le joueur doit se reconnecter.
 * @throws Error si Keycloak est injoignable : les jetons sont gardés.
 */
export function getAccessToken(): Promise<string | null> {
  // Un jeton de rafraîchissement ne sert qu'une fois : les appels simultanés partagent la même promesse.
  if (!pendingToken) {
    pendingToken = loadAccessToken().finally(() => {
      pendingToken = null;
    });
  }
  return pendingToken;
}

async function loadAccessToken(): Promise<string | null> {
  const tokens = await readTokens();
  if (!tokens) {
    return null;
  }

  const isStillValid = tokens.expiresAt > Date.now() + EXPIRY_MARGIN_MS;
  if (isStillValid) {
    return tokens.accessToken;
  }
  return refreshTokens(tokens.refreshToken);
}

async function refreshTokens(refreshToken: string): Promise<string | null> {
  try {
    const discovery = await fetchDiscoveryAsync(
      env.EXPO_PUBLIC_KEYCLOAK_ISSUER_URL,
    );
    const response = await refreshAsync(
      { clientId: CLIENT_ID, refreshToken },
      discovery,
    );
    const tokens = toTokens(response);
    await saveTokens(tokens);
    return tokens.accessToken;
  } catch (error) {
    const isRefused =
      error instanceof TokenError && error.code === 'invalid_grant';
    if (isRefused) {
      await deleteTokens();
      return null;
    }
    throw error;
  }
}
