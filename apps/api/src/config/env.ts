import { z } from 'zod';

/** Variables d'environnement de l'API, validées au démarrage. */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** Adresse du realm Keycloak, émetteur des jetons. */
  KEYCLOAK_ISSUER_URL: z.url({ protocol: /^https?$/ }),
});

export type Env = z.infer<typeof envSchema>;

/**
 * @throws Error qui nomme chaque variable manquante ou invalide, sans afficher sa valeur.
 */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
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
