import { Logger } from '@nestjs/common';
import { identityMigrations } from '@rolliste/identity';
import type { Kysely } from 'kysely';
import { type MigrationProvider, Migrator } from 'kysely/migration';

export interface ModuleMigrations {
  /** Schéma du module, où Kysely suit aussi les migrations déjà passées. */
  readonly schema: string;
  readonly provider: MigrationProvider;
}

export const MODULE_MIGRATIONS: readonly ModuleMigrations[] = [
  identityMigrations,
];

/**
 * Applique les migrations en attente, module par module ; chaque migration tourne dans une
 * transaction.
 * @throws Error à la première migration en échec, avec sa cause.
 */
export async function runMigrations(
  db: Kysely<unknown>,
  modules: readonly ModuleMigrations[] = MODULE_MIGRATIONS,
): Promise<void> {
  for (const { schema, provider } of modules) {
    const migrator = new Migrator({
      db,
      provider,
      migrationTableSchema: schema,
    });
    const { error, results = [] } = await migrator.migrateToLatest();
    for (const { migrationName, status } of results) {
      Logger.log(`${schema} : ${migrationName} (${status})`, 'Migrations');
    }
    if (error !== undefined) {
      throw new Error(`Échec des migrations du schéma ${schema}`, {
        cause: error,
      });
    }
  }
}
