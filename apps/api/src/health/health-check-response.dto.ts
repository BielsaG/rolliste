import {
  ApiProperty,
  ApiPropertyOptional,
  getSchemaPath,
} from '@nestjs/swagger';

/** Résultat de la vérification d'une dépendance (base de données…). */
export class HealthIndicatorDto {
  @ApiProperty({
    description: 'État de la dépendance : `up` si elle répond, `down` sinon.',
    enum: ['up', 'down'],
    example: 'up',
  })
  status!: 'up' | 'down';

  @ApiProperty({
    description: 'Durée de la vérification, en millisecondes.',
    example: 12,
  })
  responseTime!: number;

  @ApiPropertyOptional({
    description:
      "Cause de l'indisponibilité, sans détail technique (présente seulement si `down`).",
    example: 'Base de données indisponible',
  })
  message?: string;
}

/** Dictionnaire « nom de la dépendance → résultat ». */
const indicatorMap = {
  type: 'object',
  additionalProperties: { $ref: getSchemaPath(HealthIndicatorDto) },
} as const;

/** Réponse de `GET /health`. */
export class HealthCheckResponseDto {
  @ApiProperty({
    description:
      "État global : `ok` si tout répond, `error` si une dépendance est indisponible, `shutting_down` pendant l'arrêt de l'API.",
    enum: ['ok', 'error', 'shutting_down'],
    example: 'ok',
  })
  status!: 'ok' | 'error' | 'shutting_down';

  @ApiProperty({ ...indicatorMap, description: 'Dépendances disponibles.' })
  info!: Record<string, HealthIndicatorDto>;

  @ApiProperty({ ...indicatorMap, description: 'Dépendances indisponibles.' })
  error!: Record<string, HealthIndicatorDto>;

  @ApiProperty({
    ...indicatorMap,
    description: 'Toutes les dépendances vérifiées.',
  })
  details!: Record<string, HealthIndicatorDto>;
}
