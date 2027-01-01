import { identityMigrations } from '@rolliste/identity';
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Pool } from 'pg';
import { runMigrations } from './run-migrations';

describe('runMigrations', () => {
  let container: StartedPostgreSqlContainer;
  let db: Kysely<unknown>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:18').start();
    db = new Kysely<unknown>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString: container.getConnectionUri() }),
      }),
    });
  });

  afterAll(async () => {
    await db?.destroy();
    await container?.stop();
  });

  it('applique les migrations de chaque module, une seule fois', async () => {
    await runMigrations(db);
    await runMigrations(db);

    const { rows } = await sql<{ name: string }>`
      select name from identity.kysely_migration order by name`.execute(db);
    const migrations = await identityMigrations.provider.getMigrations();
    expect(rows.map(({ name }) => name)).toEqual(Object.keys(migrations));
  });

  it('nomme le schéma dont une migration échoue', async () => {
    const failing = {
      schema: 'en_echec',
      provider: {
        getMigrations: () =>
          Promise.resolve({
            '001-echec': { up: () => Promise.reject(new Error('Erreur SQL')) },
          }),
      },
    };

    await expect(runMigrations(db, [failing])).rejects.toThrow(
      'Échec des migrations du schéma en_echec',
    );
  });
});
