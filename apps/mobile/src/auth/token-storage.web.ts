import type { Tokens } from './token-storage';

// Pas de stockage sécurisé dans un navigateur : jetons perdus au rechargement.
let currentTokens: Tokens | null = null;

export async function saveTokens(tokens: Tokens): Promise<void> {
  currentTokens = tokens;
}

export async function readTokens(): Promise<Tokens | null> {
  return currentTokens;
}

export async function deleteTokens(): Promise<void> {
  currentTokens = null;
}
