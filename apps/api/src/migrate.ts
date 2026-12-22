import { Logger } from '@nestjs/common';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import { validateDatabaseEnv } from './config/env';
import { runMigrations } from './database/run-migrations';

/** Point d'entrée de `npm run db:migrate`, lancé avant l'API à chaque déploiement. */
async function migrate(): Promise<void> {
  const { DATABASE_URL } = validateDatabaseEnv(process.env);
  const db = new Kysely<unknown>({
    dialect: new PostgresDialect({
      pool: new Pool({ connectionString: DATABASE_URL }),
    }),
  });
  try {
    await runMigrations(db);
    Logger.log('Base de données à jour', 'Migrations');
  } finally {
    await db.destroy();
  }
}

migrate().catch((error: unknown) => {
  Logger.error(
    error instanceof Error ? error.message : String(error),
    error instanceof Error && error.cause instanceof Error
      ? error.cause.stack
      : undefined,
    'Migrations',
  );
  process.exit(1);
});
