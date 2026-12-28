import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

const STORAGE_KEY = 'auth-tokens';

const tokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresAt: z.number().int().nonnegative(),
});

export type Tokens = z.infer<typeof tokensSchema>;

export async function saveTokens(tokens: Tokens): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(tokens));
}

/** Renvoie null si aucun jeton n'est enregistré ou si leur format n'est plus valide. */
export async function readTokens(): Promise<Tokens | null> {
  const value = await SecureStore.getItemAsync(STORAGE_KEY);
  if (!value) {
    return null;
  }
  try {
    return tokensSchema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}

export async function deleteTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEY);
}
