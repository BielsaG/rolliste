import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Migrator } from 'kysely/migration';
import { Pool } from 'pg';
import { TagTakenError } from '../../domain/errors';
import { Tag } from '../../domain/tag';
import { createDatabase } from './database';
import { identityMigrations } from './identity-migrations';
import { KyselyProfileRepository } from './kysely-profile.repository';

describe('KyselyProfileRepository', () => {
  let container: StartedPostgreSqlContainer;
  let pool: Pool;
  let admin: Kysely<unknown>;
  let repository: KyselyProfileRepository;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:18').start();
    pool = new Pool({ connectionString: container.getConnectionUri() });
    admin = new Kysely<unknown>({ dialect: new PostgresDialect({ pool }) });
    const { error } = await new Migrator({
      db: admin,
      provider: identityMigrations.provider,
      migrationTableSchema: identityMigrations.schema,
    }).migrateToLatest();
    if (error !== undefined) {
      throw new Error('Migrations en échec', { cause: error });
    }
    repository = new KyselyProfileRepository(createDatabase(pool));
  });

  afterEach(async () => {
    await sql`truncate identity.profile cascade`.execute(admin);
  });

  afterAll(async () => {
    await admin?.destroy();
    await container?.stop();
  });

  const createGandalf = (tag = 4821) =>
    repository.create({
      keycloakId: 'kc-gandalf',
      pseudo: 'Gandalf',
      tag: Tag.of(tag),
    });

  it('crée un profil puis le retrouve par son identifiant Keycloak', async () => {
    const created = await createGandalf();

    expect(created?.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(await repository.findByKeycloakId('kc-gandalf')).toEqual(created);
  });

  it('ne trouve pas un compte inconnu', async () => {
    expect(await repository.findByKeycloakId('kc-inconnu')).toBeUndefined();
  });

  it('ne crée pas un second profil pour le même compte', async () => {
    await createGandalf();

    expect(await createGandalf(1307)).toBeUndefined();
  });

  it('refuse le même tag pour un pseudo identique aux majuscules près', async () => {
    await createGandalf();

    await expect(
      repository.create({
        keycloakId: 'kc-autre',
        pseudo: 'GANDALF',
        tag: Tag.of(4821),
      }),
    ).rejects.toThrow(TagTakenError);
  });

  it('accepte le même tag pour un autre pseudo', async () => {
    await createGandalf();

    const other = await repository.create({
      keycloakId: 'kc-autre',
      pseudo: 'Saroumane',
      tag: Tag.of(4821),
    });

    expect(other?.displayName).toBe('Saroumane#4821');
  });

  it('change le pseudo et le tag', async () => {
    const created = await createGandalf();

    const renamed = await repository.rename(
      created?.id ?? '',
      'Mithrandir',
      Tag.of(1307),
    );

    expect(renamed.displayName).toBe('Mithrandir#1307');
    expect(await repository.findByKeycloakId('kc-gandalf')).toEqual(renamed);
  });

  it('refuse de renommer vers un pseudo et un tag déjà pris', async () => {
    await createGandalf();
    const other = await repository.create({
      keycloakId: 'kc-autre',
      pseudo: 'Saroumane',
      tag: Tag.of(4821),
    });

    await expect(
      repository.rename(other?.id ?? '', 'gandalf', Tag.of(4821)),
    ).rejects.toThrow(TagTakenError);
  });

  it('laisse passer les autres erreurs de la base', async () => {
    await expect(
      repository.rename('pas-un-uuid', 'Gandalf', Tag.of(4821)),
    ).rejects.toThrow('invalid input syntax for type uuid');
  });
});
