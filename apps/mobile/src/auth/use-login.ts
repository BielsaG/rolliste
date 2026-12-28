import {
  exchangeCodeAsync,
  makeRedirectUri,
  useAuthRequest,
  useAutoDiscovery,
} from 'expo-auth-session';
import { maybeCompleteAuthSession } from 'expo-web-browser';
import { Platform } from 'react-native';
import { env } from '@/config/env';
import { useColors } from '@/theme/use-colors';
import { saveTokens } from './token-storage';

const CLIENT_ID = 'rolliste-mobile';
// Keycloak refuse « rolliste:// » : il faut la forme « rolliste:/// ».
const REDIRECT_URI = makeRedirectUri({ native: 'rolliste:///' });
// offline_access : session longue, réservée au téléphone.
const SCOPES =
  Platform.OS === 'web' ? ['openid'] : ['openid', 'offline_access'];

// Android : garde la page de Keycloak dans la fenêtre de Rolliste.
const BROWSER_OPTIONS = {
  createTask: false,
  useProxyActivity: false,
  showTitle: true,
};

// Version web : referme la fenêtre de connexion au retour de Keycloak.
maybeCompleteAuthSession();

/** Connexion du joueur par Keycloak (code + PKCE). */
export function useLogin() {
  const colors = useColors();
  const discovery = useAutoDiscovery(env.EXPO_PUBLIC_KEYCLOAK_ISSUER_URL);
  const [request, , promptAsync] = useAuthRequest(
    { clientId: CLIENT_ID, redirectUri: REDIRECT_URI, scopes: SCOPES },
    discovery,
  );

  /**
   * @returns false si le joueur a fermé la page de connexion.
   * @throws Error si Keycloak refuse la connexion ou ne répond pas.
   */
  async function login(): Promise<boolean> {
    if (!request?.codeVerifier || !discovery) {
      throw new Error('Connexion indisponible');
    }

    // 1. Ouvrir la page de Keycloak dans le navigateur
    const result = await promptAsync({
      ...BROWSER_OPTIONS,
      toolbarColor: colors.background,
    });
    if (result.type === 'error') {
      throw new Error('Connexion refusée', { cause: result.error });
    }
    if (result.type !== 'success') {
      return false;
    }

    const { code } = result.params;
    if (!code) {
      throw new Error('Code temporaire absent');
    }

    // 2. Échanger le code temporaire contre les jetons
    const { accessToken, refreshToken, issuedAt, expiresIn } =
      await exchangeCodeAsync(
        {
          clientId: CLIENT_ID,
          redirectUri: REDIRECT_URI,
          code,
          extraParams: { code_verifier: request.codeVerifier },
        },
        discovery,
      );
    if (!refreshToken) {
      throw new Error('Jeton de rafraîchissement absent');
    }

    // 3. Ranger les jetons
    const expiresAt = (issuedAt + (expiresIn ?? 0)) * 1000;
    await saveTokens({
      accessToken,
      refreshToken,
      expiresAt,
    });
    return true;
  }

  return { login, isReady: request !== null };
}
