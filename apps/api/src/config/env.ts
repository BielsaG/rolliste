import { z } from 'zod';

const databaseEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

/** Variables d'environnement de l'API, validées au démarrage. */
const envSchema = databaseEnvSchema.extend({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  /** Adresse du realm Keycloak, émetteur des jetons. */
  KEYCLOAK_ISSUER_URL: z.url({ protocol: /^https?$/ }),
  /** Secret du client Keycloak `rolliste-web` (site MJ). */
  KEYCLOAK_WEB_CLIENT_SECRET: z.string().min(1),
  /** Adresse publique de l'API, où Keycloak renvoie le MJ. */
  API_URL: z.url({ protocol: /^https?$/ }),
  /** Adresse du site MJ, ouverte après la connexion. */
  WEB_URL: z.url({ protocol: /^https?$/ }),
  /** Clé AES-256 (32 octets en base64) qui chiffre les jetons des sessions. */
  SESSION_ENCRYPTION_KEY: z
    .base64()
    .refine((key) => Buffer.from(key, 'base64').length === 32),
});

export type Env = z.infer<typeof envSchema>;
export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;

/**
 * @throws Error qui nomme chaque variable manquante ou invalide, sans afficher sa valeur.
 */
export function validateEnv(config: Record<string, unknown>): Env {
  return parseEnv(envSchema, config);
}

/** Variables utiles aux migrations, lancées sans le reste de l'API. */
export function validateDatabaseEnv(
  config: Record<string, unknown>,
): DatabaseEnv {
  return parseEnv(databaseEnvSchema, config);
}

function parseEnv<T extends z.ZodType>(
  schema: T,
  config: Record<string, unknown>,
): z.infer<T> {
  const result = schema.safeParse(config);
  if (result.success) {
    return result.data;
  }
  const details = result.error.issues.map((issue) => {
    const name = String(issue.path[0]);
    const reason =
      config[name] === undefined || config[name] === ''
        ? 'variable obligatoire absente'
        : 'valeur invalide';
    return `- ${name} : ${reason}`;
  });
  throw new Error(`Configuration invalide :\n${details.join('\n')}`);
}
