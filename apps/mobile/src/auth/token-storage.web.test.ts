import { deleteTokens, readTokens, saveTokens } from './token-storage.web';

const tokens = {
  accessToken: 'jeton-acces',
  refreshToken: 'jeton-refresh',
  expiresAt: 1_300_000,
};

describe('token-storage (web)', () => {
  beforeEach(async () => {
    await deleteTokens();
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
