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

const tokens = { accessToken: 'jeton-acces', refreshToken: 'jeton-refresh' };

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

  it('efface les jetons', async () => {
    await saveTokens(tokens);
    await deleteTokens();
    expect(await readTokens()).toBeNull();
  });
});
