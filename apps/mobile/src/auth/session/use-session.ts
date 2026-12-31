import { type DiscoveryDocument, fetchDiscoveryAsync } from 'expo-auth-session';
import { useEffect, useState } from 'react';
import { env } from '@/config/env';
import { getAccessToken } from './session';

/** Un joueur déconnecté reçoit les adresses de Keycloak, utiles pour se connecter. */
export type Session =
  | { status: 'loading' | 'connected' | 'unreachable' }
  | { status: 'disconnected'; discovery: DiscoveryDocument };

async function checkSession(): Promise<Session> {
  try {
    const accessToken = await getAccessToken();
    if (accessToken) {
      return { status: 'connected' };
    }
    const discovery = await fetchDiscoveryAsync(
      env.EXPO_PUBLIC_KEYCLOAK_ISSUER_URL,
    );
    return { status: 'disconnected', discovery };
  } catch {
    return { status: 'unreachable' };
  }
}

/** Vérifie à l'ouverture de l'écran si le joueur est encore connecté. */
export function useSession() {
  const [session, setSession] = useState<Session>({ status: 'loading' });

  useEffect(() => {
    void checkSession().then(setSession);
  }, []);

  async function retry() {
    setSession({ status: 'loading' });
    setSession(await checkSession());
  }

  return { session, retry };
}
