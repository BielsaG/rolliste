import { env, validateEnv } from './env';

describe('validateEnv', () => {
  it("lit l'adresse de l'API", () => {
    expect(env.EXPO_PUBLIC_API_URL).toBe('https://api.rolliste.test');
  });

  it("lit l'adresse de Keycloak", () => {
    expect(env.EXPO_PUBLIC_KEYCLOAK_ISSUER_URL).toBe(
      'https://auth.rolliste.test/realms/rolliste',
    );
  });

  it('nomme la variable obligatoire absente', () => {
    expect(() => validateEnv({})).toThrow(
      'EXPO_PUBLIC_API_URL : variable obligatoire absente',
    );
  });

  it('refuse une adresse qui n’est pas en http ou https', () => {
    expect(() =>
      validateEnv({ EXPO_PUBLIC_API_URL: 'mailto:api@rolliste.test' }),
    ).toThrow('EXPO_PUBLIC_API_URL : valeur invalide');
  });
});
