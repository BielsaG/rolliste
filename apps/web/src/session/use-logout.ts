import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionQuery } from './session-query';

const LOGOUT_URL = '/api/v1/auth/logout';
const TIMEOUT_MS = 10_000;

/** Déconnecte le MJ. L'écran affiché suit ensuite l'état de la session. */
export function useLogout() {
  const queryClient = useQueryClient();
  const { mutate, isPending, isError } = useMutation({
    mutationFn: async () => {
      const response = await fetch(LOGOUT_URL, {
        method: 'POST',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`Déconnexion impossible : réponse ${response.status}`);
      }
    },
    onSuccess: async () => {
      // Une lecture commencée avant la déconnexion ne doit pas rétablir l'ancien état.
      await queryClient.cancelQueries(sessionQuery);
      queryClient.setQueryData(sessionQuery.queryKey, { connected: false });
    },
    // Hors ligne, l'échec s'affiche tout de suite.
    networkMode: 'always',
  });

  return { logOut: () => mutate(), isPending, isError };
}
