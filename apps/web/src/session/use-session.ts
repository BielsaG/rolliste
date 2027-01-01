import { useQuery } from '@tanstack/react-query';
import { sessionMarker } from './session-marker';
import { sessionQuery } from './session-query';

export type SessionStatus =
  'loading' | 'connected' | 'disconnected' | 'expired' | 'unreachable';

export function useSession(): { status: SessionStatus; retry: () => void } {
  const { data, isError, isFetching, refetch } = useQuery(sessionQuery);

  function readStatus(): SessionStatus {
    // Une coupure passagère ne fait pas quitter la page au MJ connecté.
    if (data?.connected) {
      return 'connected';
    }
    if (isError) {
      return isFetching ? 'loading' : 'unreachable';
    }
    if (data && sessionMarker.isSet()) {
      return 'expired';
    }
    if (data && !data.connected) {
      return 'disconnected';
    }
    return 'loading';
  }

  return { status: readStatus(), retry: () => void refetch() };
}
