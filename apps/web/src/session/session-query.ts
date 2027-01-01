import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { sessionMarker } from './session-marker';

const SESSION_URL = '/api/v1/auth/session';
const TIMEOUT_MS = 10_000;

const sessionSchema = z.object({ connected: z.boolean() });

/** Demande à l'API si une session est ouverte : le cookie n'est pas lisible par le site. */
export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: async () => {
    const response = await fetch(SESSION_URL, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Session illisible : réponse ${response.status}`);
    }
    const session = sessionSchema.parse(await response.json());
    if (session.connected) {
      sessionMarker.set();
    }
    return session;
  },
  // L'écran propose « Réessayer » : l'échec s'affiche tout de suite, même hors ligne.
  retry: false,
  networkMode: 'always',
});
