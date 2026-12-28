import { deleteTokens, readTokens, saveTokens } from './token-storage';

const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  setItemAsync: async (key: string, value: string) => {
    mockStore.set(key, value);
  },
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  deleteItemAsync: async (key: string) => {
    mockStore.delete(key);
  },
}));

const tokens = {
  accessToken: 'jeton-acces',
  refreshToken: 'jeton-refresh',
  expiresAt: 1_300_000,
};

describe('token-storage', () => {
  beforeEach(() => {
    mockStore.clear();
  });

  it('relit les jetons enregistrés', async () => {
    await saveTokens(tokens);

    expect(await readTokens()).toEqual(tokens);
  });

  it("renvoie null quand aucun jeton n'est enregistré", async () => {
    expect(await readTokens()).toBeNull();
  });

  it("renvoie null quand les jetons enregistrés n'ont pas de date d'expiration", async () => {
    mockStore.set(
      'auth-tokens',
      JSON.stringify({ accessToken: 'ancien', refreshToken: 'ancien' }),
    );

    expect(await readTokens()).toBeNull();
  });

  it('efface les jetons', async () => {
    await saveTokens(tokens);
    await deleteTokens();
    expect(await readTokens()).toBeNull();
  });
});
