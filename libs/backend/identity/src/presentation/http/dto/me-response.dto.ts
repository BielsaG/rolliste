import { ApiProperty } from '@nestjs/swagger';

export class MeResponseDto {
  @ApiProperty({
    description:
      "Pseudo choisi à l'inscription ; deux joueurs peuvent avoir le même.",
    example: 'Gandalf',
  })
  readonly pseudo!: string;
}
