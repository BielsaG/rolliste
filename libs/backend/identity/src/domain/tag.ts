import { InvalidTagError } from './errors';

export class Tag {
  static readonly MIN = 1000;
  static readonly MAX = 9999;

  private constructor(readonly value: number) {}

  /**
   * @param(value)
   * @throws InvalidTagError si la valeur n'est pas un entier de 1000 à 9999.
   */
  static of(value: number): Tag {
    if (!Number.isInteger(value) || value < Tag.MIN || value > Tag.MAX) {
      throw new InvalidTagError(value);
    }
    return new Tag(value);
  }
}
