import { type Kysely, sql } from 'kysely';
import { IDENTITY_SCHEMA } from '../database';

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .withSchema(IDENTITY_SCHEMA)
    .createTable('profile')
    .addColumn('id', 'uuid', (col) => col.primaryKey().defaultTo(sql`uuidv7()`))
    // `sub` OIDC : chaîne opaque de 255 caractères au plus, pas forcément un UUID.
    .addColumn('keycloak_id', 'text', (col) =>
      col
        .notNull()
        .unique()
        .check(sql`char_length(keycloak_id) <= 255`),
    )
    .addColumn('pseudo', 'text', (col) =>
      col.notNull().check(sql`char_length(pseudo) between 2 and 32`),
    )
    .addColumn('tag', 'smallint', (col) =>
      col.notNull().check(sql`tag between 1000 and 9999`),
    )
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .execute();

  // Un tag par pseudo, sans tenir compte des majuscules (comme un BattleTag).
  await sql`create unique index profile_pseudo_tag_key
    on ${sql.table(`${IDENTITY_SCHEMA}.profile`)} (lower(pseudo), tag)`.execute(
    db,
  );
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.withSchema(IDENTITY_SCHEMA).dropTable('profile').execute();
}
