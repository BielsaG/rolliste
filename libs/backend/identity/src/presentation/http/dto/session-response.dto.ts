import { ApiProperty } from '@nestjs/swagger';

export class SessionResponseDto {
  @ApiProperty({
    description: 'Vrai si une session est ouverte dans ce navigateur.',
  })
  readonly connected!: boolean;
}
