import { renderHook } from '@testing-library/react-native';
import { exchangeCodeAsync, useAuthRequest } from 'expo-auth-session';
import { saveTokens } from '../token-storage/token-storage';
import { useLogin } from './use-login';

jest.mock('expo-auth-session', () => ({
  makeRedirectUri: () => 'rolliste://',
  useAuthRequest: jest.fn(),
  exchangeCodeAsync: jest.fn(),
}));
jest.mock('../token-storage/token-storage', () => ({ saveTokens: jest.fn() }));

const DISCOVERY = { tokenEndpoint: 'https://auth.rolliste.test/token' };

/** Simule ce que le navigateur renvoie à l'application. */
function mockBrowserResult(result: object) {
  jest
    .mocked(useAuthRequest)
    .mockReturnValue([
      { codeVerifier: 'secret-pkce' },
      null,
      async () => result,
    ] as unknown as ReturnType<typeof useAuthRequest>);
}

function mockKeycloakTokens(tokens: object) {
  jest
    .mocked(exchangeCodeAsync)
    .mockResolvedValue(tokens as Awaited<ReturnType<typeof exchangeCodeAsync>>);
}

describe('useLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('échange le code avec le secret PKCE, puis range les jetons', async () => {
    mockBrowserResult({ type: 'success', params: { code: 'code-temporaire' } });
    mockKeycloakTokens({
      accessToken: 'acces',
      refreshToken: 'refresh',
      issuedAt: 1_000,
      expiresIn: 300,
    });
    const { result } = await renderHook(() => useLogin('login', DISCOVERY));

    expect(await result.current.login()).toBe(true);

    expect(exchangeCodeAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'code-temporaire',
        extraParams: { code_verifier: 'secret-pkce' },
      }),
      expect.anything(),
    );
    expect(saveTokens).toHaveBeenCalledWith({
      accessToken: 'acces',
      refreshToken: 'refresh',
      expiresAt: 1_300_000,
    });
  });

  it('demande toujours le mot de passe', async () => {
    mockBrowserResult({ type: 'cancel' });
    await renderHook(() => useLogin('login', DISCOVERY));

    expect(useAuthRequest).toHaveBeenCalledWith(
      expect.objectContaining({ extraParams: { prompt: 'login' } }),
      expect.anything(),
    );
  });

  it("ouvre le formulaire d'inscription", async () => {
    mockBrowserResult({ type: 'cancel' });
    await renderHook(() => useLogin('register', DISCOVERY));

    expect(useAuthRequest).toHaveBeenCalledWith(
      expect.objectContaining({ extraParams: { prompt: 'create' } }),
      expect.anything(),
    );
  });

  it('ne range rien quand le joueur ferme la page de connexion', async () => {
    mockBrowserResult({ type: 'cancel' });
    const { result } = await renderHook(() => useLogin('login', DISCOVERY));

    expect(await result.current.login()).toBe(false);

    expect(saveTokens).not.toHaveBeenCalled();
  });

  it('signale une connexion refusée par Keycloak', async () => {
    mockBrowserResult({ type: 'error' });
    const { result } = await renderHook(() => useLogin('login', DISCOVERY));

    await expect(result.current.login()).rejects.toThrow('Connexion refusée');
  });

  it('signale un jeton de rafraîchissement absent', async () => {
    mockBrowserResult({ type: 'success', params: { code: 'code-temporaire' } });
    mockKeycloakTokens({ accessToken: 'acces' });
    const { result } = await renderHook(() => useLogin('login', DISCOVERY));

    await expect(result.current.login()).rejects.toThrow(
      'Jeton de rafraîchissement absent',
    );
    expect(saveTokens).not.toHaveBeenCalled();
  });
});
