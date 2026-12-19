import { Controller, Get } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import {
  HealthCheckResponseDto,
  HealthIndicatorDto,
} from './health-check-response.dto';
import { PostgresHealthIndicator } from './postgres.health';

const DATABASE_UP = { status: 'up', responseTime: 12 };
const DATABASE_DOWN = {
  status: 'down',
  message: 'Base de données indisponible',
  responseTime: 3,
};

/** Sonde de santé, lue par l'orchestrateur et la supervision. */
@ApiTags('Santé')
@ApiExtraModels(HealthIndicatorDto)
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly postgres: PostgresHealthIndicator,
  ) {}

  @Get()
  // La documentation automatique de Terminus est en anglais : on écrit la nôtre.
  @HealthCheck({ swaggerDocumentation: false })
  @ApiOperation({
    summary: "État de l'API et de sa base de données",
    description:
      'Répond 200 si tout est disponible, 503 si une dépendance est indisponible. ' +
      'Le détail de chaque dépendance figure dans `details`.',
  })
  @ApiOkResponse({
    description: "L'API et toutes ses dépendances répondent.",
    type: HealthCheckResponseDto,
    example: {
      status: 'ok',
      info: { database: DATABASE_UP },
      error: {},
      details: { database: DATABASE_UP },
    },
  })
  @ApiServiceUnavailableResponse({
    description: 'Au moins une dépendance est indisponible.',
    type: HealthCheckResponseDto,
    example: {
      status: 'error',
      info: {},
      error: { database: DATABASE_DOWN },
      details: { database: DATABASE_DOWN },
    },
  })
  check() {
    return this.health.check([() => this.postgres.isHealthy('database')]);
  }
}
