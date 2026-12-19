import { z } from 'zod';

/**
 * Variables d'environnement lues par l'API (configuration « 12-factor »).
 * Elles sont validées une seule fois, au démarrage : une valeur absente ou invalide
 * arrête l'API avant qu'elle n'accepte la moindre requête.
 */
export const envSchema = z.object({
  /** Environnement d'exécution. La documentation OpenAPI est masquée en production. */
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  /** Port HTTP de l'API (nommé API_PORT pour ne pas gêner les autres applications du dépôt). */
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  /** Adresse de connexion à PostgreSQL, au format postgresql://utilisateur:mot-de-passe@hôte:port/base. */
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

/** Configuration validée de l'API. */
export type Env = z.infer<typeof envSchema>;

/**
 * Valide les variables d'environnement. Appelée par `ConfigModule` au démarrage.
 *
 * @param config Variables brutes (fichier `.env` et environnement du processus).
 * @returns La configuration typée, avec les valeurs par défaut appliquées.
 * @throws Error dont le message nomme chaque variable manquante ou invalide, sans
 * jamais afficher sa valeur (elle peut contenir un mot de passe).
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
