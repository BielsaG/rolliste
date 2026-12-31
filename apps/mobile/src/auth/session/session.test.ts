import {
  fetchDiscoveryAsync,
  refreshAsync,
  TokenError,
} from 'expo-auth-session';
import { getAccessToken } from './session';
import {
  deleteTokens,
  readTokens,
  saveTokens,
} from '../token-storage/token-storage';

jest.mock('expo-auth-session', () => ({
  ...jest.requireActual('expo-auth-session'),
  fetchDiscoveryAsync: jest.fn(),
  refreshAsync: jest.fn(),
}));
jest.mock('../token-storage/token-storage', () => ({
  readTokens: jest.fn(),
  saveTokens: jest.fn(),
  deleteTokens: jest.fn(),
}));

const NOW = 1_000_000;

/** Simule des jetons enregistrés, valables encore remainingMs millisecondes. */
function mockStoredTokens(remainingMs: number) {
  jest.mocked(readTokens).mockResolvedValue({
    accessToken: 'ancien-acces',
    refreshToken: 'ancien-refresh',
    expiresAt: NOW + remainingMs,
  });
}

describe('getAccessToken', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
    jest
      .mocked(fetchDiscoveryAsync)
      .mockResolvedValue({ tokenEndpoint: 'https://auth.rolliste.test/token' });
    jest.mocked(refreshAsync).mockResolvedValue({
      accessToken: 'nouvel-acces',
      refreshToken: 'nouveau-refresh',
      issuedAt: 1_000,
      expiresIn: 300,
    } as Awaited<ReturnType<typeof refreshAsync>>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renvoie null quand aucun jeton n'est enregistré", async () => {
    jest.mocked(readTokens).mockResolvedValue(null);

    expect(await getAccessToken()).toBeNull();

    expect(refreshAsync).not.toHaveBeenCalled();
  });

  it("renvoie le jeton d'accès encore valable sans le renouveler", async () => {
    mockStoredTokens(60_000);

    expect(await getAccessToken()).toBe('ancien-acces');

    expect(refreshAsync).not.toHaveBeenCalled();
  });

  it.each([
    ['expiré', -1],
    ['sur le point d’expirer', 10_000],
  ])('renouvelle un jeton %s et range les nouveaux', async (_, remainingMs) => {
    mockStoredTokens(remainingMs);

    expect(await getAccessToken()).toBe('nouvel-acces');

    expect(refreshAsync).toHaveBeenCalledWith(
      { clientId: 'rolliste-mobile', refreshToken: 'ancien-refresh' },
      expect.anything(),
    );
    expect(saveTokens).toHaveBeenCalledWith({
      accessToken: 'nouvel-acces',
      refreshToken: 'nouveau-refresh',
      expiresAt: 1_300_000,
    });
  });

  it("ne lance qu'un renouvellement pour deux appels simultanés", async () => {
    mockStoredTokens(-1);

    const results = await Promise.all([getAccessToken(), getAccessToken()]);

    expect(results).toEqual(['nouvel-acces', 'nouvel-acces']);
    expect(refreshAsync).toHaveBeenCalledTimes(1);
  });

  it('efface les jetons et renvoie null quand Keycloak refuse', async () => {
    mockStoredTokens(-1);
    jest
      .mocked(refreshAsync)
      .mockRejectedValue(new TokenError({ error: 'invalid_grant' }));

    expect(await getAccessToken()).toBeNull();

    expect(deleteTokens).toHaveBeenCalled();
  });

  it('garde les jetons sans réseau, puis réussit au nouvel essai', async () => {
    mockStoredTokens(-1);
    jest
      .mocked(fetchDiscoveryAsync)
      .mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(getAccessToken()).rejects.toThrow('Network request failed');
    expect(deleteTokens).not.toHaveBeenCalled();

    expect(await getAccessToken()).toBe('nouvel-acces');
  });

  it('garde les jetons quand Keycloak est en panne', async () => {
    mockStoredTokens(-1);
    jest
      .mocked(refreshAsync)
      .mockRejectedValue(new TokenError({ error: 'server_error' }));

    await expect(getAccessToken()).rejects.toThrow();

    expect(deleteTokens).not.toHaveBeenCalled();
  });
});
