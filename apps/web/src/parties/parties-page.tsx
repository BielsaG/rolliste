import { Navigate } from '@tanstack/react-router';
import { useLogout } from '../session/use-logout';
import { useSession } from '../session/use-session';

/** Page « Mes parties », provisoire et vide. */
export function PartiesPage() {
  const { status } = useSession();
  const { logOut, isPending, isError } = useLogout();

  // L'accueil propose de se connecter ou de réessayer.
  if (status === 'disconnected' || status === 'unreachable') {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="page">
      <title>Mes parties – Rolliste</title>
      {status === 'loading' ? (
        <p role="status" className="loading">
          Chargement…
        </p>
      ) : (
        <>
          <h1>Mes parties</h1>
          <button
            type="button"
            className="button"
            onClick={logOut}
            disabled={isPending}
            aria-busy={isPending}
          >
            Se déconnecter
          </button>
          {isError && (
            <p role="alert" className="error">
              La déconnexion n’a pas abouti, réessayez.
            </p>
          )}
        </>
      )}
    </main>
  );
}
