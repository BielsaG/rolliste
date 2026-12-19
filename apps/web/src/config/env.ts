import { z } from 'zod';

z.config(z.locales.fr());

const envSchema = z.object({
  VITE_API_URL: z.url({ protocol: /^https?$/ }),
});

export type Env = z.infer<typeof envSchema>;

/**
 * @throws Error qui nomme chaque variable manquante ou invalide.
 */
export function validateEnv(config: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(
      `Configuration invalide :\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

export const env = validateEnv({
  VITE_API_URL: import.meta.env.VITE_API_URL,
});
