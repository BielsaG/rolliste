import { Inject, Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import type { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

/** Délai maximal de la vérification de la base. */
const CHECK_TIMEOUT = '3s';

/** Indicateur de santé de PostgreSQL : exécute une requête minimale. */
@Injectable()
export class PostgresHealthIndicator {
  private readonly logger = new Logger(PostgresHealthIndicator.name);

  constructor(
    private readonly healthIndicator: HealthIndicatorService,
    @Inject(PG_POOL) private readonly pool: Pool,
  ) {}

  /**
   * Vérifie que la base répond.
   *
   * @param key Nom de l'indicateur dans la réponse de `/health`.
   */
  isHealthy(key: string) {
    return (
      this.healthIndicator
        .check(key)
        // Rien n'est renvoyé : le résultat de la requête n'a pas à figurer dans la réponse.
        .attempt(async () => {
          await this.pool.query('SELECT 1');
        })
        .withTimeout(CHECK_TIMEOUT)
        // Route publique : la cause technique (adresse, port…) va dans les journaux de
        // l'API, pas dans la réponse.
        .withFailureData((error) => {
          this.logger.warn(
            `PostgreSQL injoignable : ${error instanceof Error ? error.message : String(error)}`,
          );
          return { message: 'Base de données indisponible' };
        })
    );
  }
}
