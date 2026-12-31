import { fetchDiscoveryAsync, revokeAsync } from 'expo-auth-session';
import { deleteTokens, readTokens } from '../token-storage/token-storage';
import { logout } from './logout';

jest.mock('expo-auth-session', () => ({
  fetchDiscoveryAsync: jest.fn(),
  revokeAsync: jest.fn(),
  TokenTypeHint: { RefreshToken: 'refresh_token' },
}));
jest.mock('../token-storage/token-storage', () => ({
  readTokens: jest.fn(),
  deleteTokens: jest.fn(),
}));

const DISCOVERY = { revocationEndpoint: 'https://auth.rolliste.test/revoke' };

/** Laisse finir la révocation, lancée sans être attendue. */
function waitForRevocation() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe('logout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .mocked(fetchDiscoveryAsync)
      .mockResolvedValue(
        DISCOVERY as Awaited<ReturnType<typeof fetchDiscoveryAsync>>,
      );
    jest.mocked(readTokens).mockResolvedValue({
      accessToken: 'acces',
      refreshToken: 'refresh',
      expiresAt: 0,
    });
  });

  it('efface les jetons et révoque la session Keycloak', async () => {
    await logout();
    await waitForRevocation();

    expect(deleteTokens).toHaveBeenCalled();
    expect(revokeAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        token: 'refresh',
        tokenTypeHint: 'refresh_token',
      }),
      DISCOVERY,
    );
  });

  it('efface les jetons même sans réseau', async () => {
    jest
      .mocked(fetchDiscoveryAsync)
      .mockRejectedValue(new Error('Pas de réseau'));

    await logout();
    await waitForRevocation();

    expect(deleteTokens).toHaveBeenCalled();
    expect(revokeAsync).not.toHaveBeenCalled();
  });

  it('n’attend pas la réponse de Keycloak', async () => {
    jest
      .mocked(fetchDiscoveryAsync)
      .mockReturnValue(new Promise(() => undefined));

    await logout();

    expect(deleteTokens).toHaveBeenCalled();
  });

  it('ne contacte pas Keycloak quand aucun jeton n’est enregistré', async () => {
    jest.mocked(readTokens).mockResolvedValue(null);

    await logout();
    await waitForRevocation();

    expect(fetchDiscoveryAsync).not.toHaveBeenCalled();
  });
});
