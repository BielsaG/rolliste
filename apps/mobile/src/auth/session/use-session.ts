import { useEffect, useState } from 'react';
import { getAccessToken } from './session';

export type SessionStatus =
  'loading' | 'connected' | 'disconnected' | 'unreachable';

async function checkSession(): Promise<SessionStatus> {
  try {
    const accessToken = await getAccessToken();
    return accessToken ? 'connected' : 'disconnected';
  } catch {
    return 'unreachable';
  }
}

/** Vérifie à l'ouverture de l'écran si le joueur est encore connecté. */
export function useSession() {
  const [status, setStatus] = useState<SessionStatus>('loading');

  useEffect(() => {
    void checkSession().then(setStatus);
  }, []);

  async function retry() {
    setStatus('loading');
    setStatus(await checkSession());
  }

  return { status, retry };
}
