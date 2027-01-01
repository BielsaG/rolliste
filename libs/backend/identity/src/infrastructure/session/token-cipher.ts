import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

/** Chiffre les jetons gardés en base (AES-256-GCM, ADR 0018). */
export class TokenCipher {
  /** @throws Error si la clé ne fait pas 32 octets. */
  constructor(private readonly key: Buffer) {
    if (key.length !== KEY_LENGTH) {
      throw new Error('La clé de chiffrement doit faire 32 octets');
    }
  }

  /**
   * @param context Emplacement du jeton (session et colonne) : recopié ailleurs, il devient illisible.
   */
  encrypt(token: string, context: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv, {
      authTagLength: TAG_LENGTH,
    }).setAAD(Buffer.from(context));
    return Buffer.concat([
      iv,
      cipher.update(token, 'utf8'),
      cipher.final(),
      cipher.getAuthTag(),
    ]).toString('base64url');
  }

  /** @throws Error si la valeur a été modifiée, déplacée ou chiffrée avec une autre clé. */
  decrypt(value: string, context: string): string {
    const data = Buffer.from(value, 'base64url');
    const decipher = createDecipheriv(
      ALGORITHM,
      this.key,
      data.subarray(0, IV_LENGTH),
      { authTagLength: TAG_LENGTH },
    )
      .setAAD(Buffer.from(context))
      .setAuthTag(data.subarray(-TAG_LENGTH));
    return Buffer.concat([
      decipher.update(data.subarray(IV_LENGTH, -TAG_LENGTH)),
      decipher.final(),
    ]).toString('utf8');
  }
}
