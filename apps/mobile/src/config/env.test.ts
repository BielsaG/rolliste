import { env, validateEnv } from './env';

describe('validateEnv', () => {
  it("lit l'adresse de l'API", () => {
    expect(env.EXPO_PUBLIC_API_URL).toBe('http://192.168.1.10:3000');
  });

  it('nomme la variable obligatoire absente', () => {
    expect(() => validateEnv({})).toThrow(
      'EXPO_PUBLIC_API_URL : variable obligatoire absente',
    );
  });

  it('refuse une adresse qui n’est pas en http ou https', () => {
    expect(() =>
      validateEnv({ EXPO_PUBLIC_API_URL: 'ftp://192.168.1.10' }),
    ).toThrow('EXPO_PUBLIC_API_URL : valeur invalide');
  });
});
