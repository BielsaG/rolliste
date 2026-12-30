import {
  fetchDiscoveryAsync,
  revokeAsync,
  TokenTypeHint,
} from 'expo-auth-session';
import { env } from '@/config/env';
import { CLIENT_ID } from '../keycloak';
import { deleteTokens, readTokens } from '../token-storage/token-storage';

/** Déconnecte le joueur, même sans réseau. */
export async function logout(): Promise<void> {
  const tokens = await readTokens();
  await deleteTokens();
  if (tokens) {
    // Sans attendre : une panne ne doit pas bloquer le retour à l'accueil.
    void revokeToken(tokens.refreshToken);
  }
}

/** Demande à Keycloak de fermer la session longue. */
async function revokeToken(refreshToken: string): Promise<void> {
  try {
    const discovery = await fetchDiscoveryAsync(
      env.EXPO_PUBLIC_KEYCLOAK_ISSUER_URL,
    );
    await revokeAsync(
      {
        clientId: CLIENT_ID,
        token: refreshToken,
        tokenTypeHint: TokenTypeHint.RefreshToken,
      },
      discovery,
    );
  } catch {
    // Keycloak injoignable : la session expirera d'elle-même.
  }
}
