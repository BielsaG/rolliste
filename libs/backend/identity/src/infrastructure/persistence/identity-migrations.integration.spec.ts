import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Migrator, NO_MIGRATIONS } from 'kysely/migration';
import { Pool } from 'pg';
import { identityMigrations } from './identity-migrations';

describe('Migrations du schéma identity', () => {
  let container: StartedPostgreSqlContainer;
  let db: Kysely<unknown>;
  let migrator: Migrator;

  const tables = async () => {
    const { rows } = await sql<{ name: string }>`
      select table_name as name from information_schema.tables
      where table_schema = 'identity' order by table_name`.execute(db);
    return rows.map((row) => row.name);
  };

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:18').start();
    db = new Kysely<unknown>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString: container.getConnectionUri() }),
      }),
    });
    migrator = new Migrator({
      db,
      provider: identityMigrations.provider,
      migrationTableSchema: identityMigrations.schema,
    });
  });

  afterAll(async () => {
    await db?.destroy();
    await container?.stop();
  });

  it('crée les tables du schéma identity, puis les supprime', async () => {
    expect((await migrator.migrateToLatest()).error).toBeUndefined();
    expect(await tables()).toEqual([
      'kysely_migration',
      'kysely_migration_lock',
      'login_attempt',
      'profile',
      'session',
    ]);

    expect((await migrator.migrateTo(NO_MIGRATIONS)).error).toBeUndefined();
    expect(await tables()).toEqual([
      'kysely_migration',
      'kysely_migration_lock',
    ]);
  });
});
