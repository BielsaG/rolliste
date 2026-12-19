import { env, validateEnv } from './env';

describe('validateEnv', () => {
  it("lit l'adresse de l'API", () => {
    expect(env.VITE_API_URL).toBe('https://api.rolliste.test');
  });

  it('nomme la variable obligatoire absente', () => {
    expect(() => validateEnv({})).toThrow('VITE_API_URL');
  });

  it('refuse une adresse qui n’est pas en http ou https', () => {
    expect(() =>
      validateEnv({ VITE_API_URL: 'mailto:api@rolliste.test' }),
    ).toThrow('VITE_API_URL');
  });
});
