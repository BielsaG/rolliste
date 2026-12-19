import {
  Inject,
  Logger,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import type { Env } from '../config/env';

/** Jeton d'injection du pool de connexions PostgreSQL. */
export const PG_POOL = Symbol('PG_POOL');

/** Délai maximal pour obtenir une connexion, en millisecondes. */
const CONNECTION_TIMEOUT_MS = 3000;

/**
 * Accès à PostgreSQL par le pilote `pg`.
 * Le choix d'un outil de requêtes (ORM ou constructeur de requêtes) fera l'objet d'une ADR.
 */
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): Pool => {
        const pool = new Pool({
          connectionString: config.get('DATABASE_URL', { infer: true }),
          connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
        });
        // Une connexion inactive coupée par le serveur émet une erreur : sans ce
        // gestionnaire, elle arrêterait tout le processus.
        pool.on('error', (error) => {
          Logger.warn(
            `Connexion PostgreSQL perdue : ${error.message}`,
            'DatabaseModule',
          );
        });
        return pool;
      },
    },
  ],
  exports: [PG_POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /** Ferme les connexions à l'arrêt de l'API. */
  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
