import { ApiProperty } from '@nestjs/swagger';

export class MeResponseDto {
  @ApiProperty({
    description:
      "Pseudo choisi à l'inscription ; deux joueurs peuvent avoir le même.",
    example: 'Gandalf',
  })
  readonly pseudo!: string;

  @ApiProperty({
    description:
      'Nombre de 4 chiffres tiré au hasard, unique pour un même pseudo (sans tenir compte des majuscules). Change quand le pseudo change.',
    example: 4821,
    minimum: 1000,
    maximum: 9999,
  })
  readonly tag!: number;

  @ApiProperty({
    description: 'Pseudo et tag, tels que les autres joueurs les voient.',
    example: 'Gandalf#4821',
  })
  readonly displayName!: string;
}
