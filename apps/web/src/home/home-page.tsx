import { Navigate } from '@tanstack/react-router';
import { useSession } from '../session/use-session';

const LOGIN_URL = '/api/v1/auth/login';
const REGISTER_URL = '/api/v1/auth/login?mode=register';

/** Accueil du site MJ, provisoire. */
export function HomePage({ loginFailed }: { loginFailed: boolean }) {
  const { status, retry } = useSession();

  if (status === 'connected') {
    return <Navigate to="/parties" replace />;
  }

  return (
    <main className="page page-centered">
      <title>Rolliste</title>
      <h1>Rolliste</h1>
      {status === 'loading' && (
        <p role="status" className="loading">
          Chargement…
        </p>
      )}
      {(status === 'disconnected' || status === 'expired') && (
        <>
          {loginFailed && (
            <p role="alert" className="error">
              La connexion n’a pas abouti, réessayez.
            </p>
          )}
          {status === 'expired' && !loginFailed && (
            <p role="alert" className="error">
              Votre session a expiré, reconnectez-vous.
            </p>
          )}
          {/* Lien et non requête : le navigateur doit quitter le site pour Keycloak. */}
          <a href={LOGIN_URL} className="button">
            Se connecter
          </a>
          <a href={REGISTER_URL} className="button">
            Créer un compte
          </a>
        </>
      )}
      {status === 'unreachable' && (
        <>
          <p role="alert" className="error">
            Rolliste ne répond pas. Vérifiez votre connexion, puis réessayez.
          </p>
          <button type="button" className="button" onClick={retry}>
            Réessayer
          </button>
        </>
      )}
    </main>
  );
}
