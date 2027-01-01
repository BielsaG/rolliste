import { randomBytes } from 'node:crypto';
import { TokenCipher } from './token-cipher';

describe('TokenCipher', () => {
  const cipher = new TokenCipher(randomBytes(32));

  it('retrouve le jeton chiffré', () => {
    const value = cipher.encrypt('jeton-é', 'session-1');

    expect(value).not.toContain('jeton');
    expect(cipher.decrypt(value, 'session-1')).toBe('jeton-é');
  });

  it('donne un résultat différent à chaque chiffrement', () => {
    expect(cipher.encrypt('jeton', 'session-1')).not.toBe(
      cipher.encrypt('jeton', 'session-1'),
    );
  });

  it('refuse un jeton recopié dans une autre session', () => {
    const value = cipher.encrypt('jeton', 'session-1');

    expect(() => cipher.decrypt(value, 'session-2')).toThrow();
  });

  it('refuse un jeton modifié', () => {
    const data = Buffer.from(cipher.encrypt('jeton', 'session-1'), 'base64url');
    data.writeUInt8(data.readUInt8(12) ^ 1, 12);

    expect(() =>
      cipher.decrypt(data.toString('base64url'), 'session-1'),
    ).toThrow();
  });

  it('refuse un jeton chiffré avec une autre clé', () => {
    const value = new TokenCipher(randomBytes(32)).encrypt(
      'jeton',
      'session-1',
    );

    expect(() => cipher.decrypt(value, 'session-1')).toThrow();
  });

  it('refuse une clé de mauvaise taille', () => {
    expect(() => new TokenCipher(randomBytes(16))).toThrow('32 octets');
  });
});
