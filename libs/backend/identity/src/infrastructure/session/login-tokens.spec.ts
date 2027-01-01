import { setTimeout as wait } from 'node:timers/promises';
import { LoginTokens } from './login-tokens';

describe('LoginTokens', () => {
  const loginTokens = new LoginTokens();
  const tokensOf = (name: string) => ({
    refreshToken: `refresh-${name}`,
    idToken: `id-${name}`,
  });

  it('ne mélange pas les jetons de connexions simultanées', async () => {
    const login = (name: string, delay: number) =>
      loginTokens.run(async () => {
        loginTokens.set(tokensOf(name));
        await wait(delay);
        return loginTokens.get();
      });

    expect(await Promise.all([login('a', 10), login('b', 1)])).toEqual([
      tokensOf('a'),
      tokensOf('b'),
    ]);
  });

  it('refuse des jetons hors d’une connexion', () => {
    expect(() => loginTokens.set(tokensOf('a'))).toThrow(
      'Aucune connexion en cours',
    );
  });

  it('signale une connexion sans jeton', () => {
    expect(() => loginTokens.run(() => loginTokens.get())).toThrow(
      'Aucun jeton reçu',
    );
  });
});
