import { Navigate } from '@tanstack/react-router';
import { useSession } from '../session/use-session';

/** Page « Mes parties », provisoire et vide. */
export function PartiesPage() {
  const { status } = useSession();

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
        <h1>Mes parties</h1>
      )}
    </main>
  );
}
