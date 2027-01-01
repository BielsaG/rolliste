import { randomBytes } from 'node:crypto';
import { validateEnv } from './env';

const DATABASE_URL = 'postgresql://user:secret@localhost:5432/rolliste';
const KEYCLOAK_ISSUER_URL = 'http://localhost:8080/realms/rolliste';
const REQUIRED = {
  DATABASE_URL,
  KEYCLOAK_ISSUER_URL,
  KEYCLOAK_WEB_CLIENT_SECRET: randomBytes(16).toString('hex'),
  API_URL: 'http://localhost:3000',
  WEB_URL: 'http://localhost:5173',
  SESSION_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
};

describe('validateEnv', () => {
  it('applique les valeurs par défaut quand seules les variables obligatoires sont fournies', () => {
    expect(validateEnv(REQUIRED)).toEqual({
      NODE_ENV: 'development',
      API_PORT: 3000,
      ...REQUIRED,
    });
  });

  it('convertit le port, lu comme une chaîne dans l’environnement', () => {
    expect(validateEnv({ ...REQUIRED, API_PORT: '4000' }).API_PORT).toBe(4000);
  });

  // Scénario : Cas non passant – configuration incomplète
  it('nomme la variable obligatoire absente', () => {
    expect(() => validateEnv({})).toThrow(
      'DATABASE_URL : variable obligatoire absente',
    );
  });

  it("exige l'adresse du realm Keycloak", () => {
    expect(() => validateEnv({ DATABASE_URL })).toThrow(
      'KEYCLOAK_ISSUER_URL : variable obligatoire absente',
    );
  });

  it.each([
    'KEYCLOAK_WEB_CLIENT_SECRET',
    'API_URL',
    'WEB_URL',
    'SESSION_ENCRYPTION_KEY',
  ])('exige %s pour la connexion du site MJ', (name) => {
    expect(() => validateEnv({ ...REQUIRED, [name]: undefined })).toThrow(
      `${name} : variable obligatoire absente`,
    );
  });

  it('refuse une clé de chiffrement trop courte, sans l’afficher', () => {
    const shortKey = randomBytes(16).toString('base64');
    const error = captureError(() =>
      validateEnv({ ...REQUIRED, SESSION_ENCRYPTION_KEY: shortKey }),
    );
    expect(error.message).toContain('SESSION_ENCRYPTION_KEY : valeur invalide');
    expect(error.message).not.toContain(shortKey);
  });

  it('signale une valeur invalide sans l’afficher', () => {
    const error = captureError(() =>
      validateEnv({
        ...REQUIRED,
        DATABASE_URL: 'mysql://user:secret@localhost/db',
      }),
    );
    expect(error.message).toContain('DATABASE_URL : valeur invalide');
    expect(error.message).not.toContain('secret');
  });

  it('refuse un port hors limites', () => {
    expect(() => validateEnv({ ...REQUIRED, API_PORT: '70000' })).toThrow(
      'API_PORT : valeur invalide',
    );
  });
});

function captureError(fn: () => unknown): Error {
  try {
    fn();
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
  }
  throw new Error('Aucune erreur levée');
}
