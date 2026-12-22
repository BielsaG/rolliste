export class InvalidTagError extends Error {
  override readonly name = 'InvalidTagError';

  constructor(value: number) {
    super(`Tag invalide : ${value} (attendu : un entier de 1000 à 9999).`);
  }
}

/** Le pseudo, sans tenir compte des majuscules */
export class TagTakenError extends Error {
  override readonly name = 'TagTakenError';

  constructor() {
    super('Ce tag est déjà pris pour ce pseudo.');
  }
}

export class NoFreeTagError extends Error {
  override readonly name = 'NoFreeTagError';

  constructor(readonly pseudo: string) {
    super(`Aucun tag libre trouvé pour le pseudo « ${pseudo} ».`);
  }
}
