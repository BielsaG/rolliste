import { Inject, Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import type { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

const CHECK_TIMEOUT = '3s';

@Injectable()
export class PostgresHealthIndicator {
  private readonly logger = new Logger(PostgresHealthIndicator.name);

  constructor(
    private readonly healthIndicator: HealthIndicatorService,
    @Inject(PG_POOL) private readonly pool: Pool,
  ) {}

  isHealthy(key: string) {
    return (
      this.healthIndicator
        .check(key)
        .attempt(async () => {
          await this.pool.query('SELECT 1');
        })
        .withTimeout(CHECK_TIMEOUT)
        // Route publique : la cause technique reste dans les journaux.
        .withFailureData((error) => {
          this.logger.warn(
            `PostgreSQL injoignable : ${error instanceof Error ? error.message : String(error)}`,
          );
          return { message: 'Base de données indisponible' };
        })
    );
  }
}
