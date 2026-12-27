import { z } from 'zod';

const envSchema = z.object({
  EXPO_PUBLIC_API_URL: z.url({ protocol: /^https?$/ }),
  EXPO_PUBLIC_KEYCLOAK_ISSUER_URL: z.url({ protocol: /^https?$/ }),
});

export type Env = z.infer<typeof envSchema>;

/**
 * @throws Error qui nomme chaque variable manquante ou invalide.
 */
export function validateEnv(config: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(config);
  if (result.success) {
    return result.data;
  }
  const details = result.error.issues.map((issue) => {
    const name = String(issue.path[0]);
    const reason = config[name]
      ? 'valeur invalide'
      : 'variable obligatoire absente';
    return `- ${name} : ${reason}`;
  });
  throw new Error(`Configuration invalide :\n${details.join('\n')}`);
}

// Expo n'injecte que les accès écrits en toutes lettres : process.env.EXPO_PUBLIC_…
export const env = validateEnv({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_KEYCLOAK_ISSUER_URL: process.env.EXPO_PUBLIC_KEYCLOAK_ISSUER_URL,
});
