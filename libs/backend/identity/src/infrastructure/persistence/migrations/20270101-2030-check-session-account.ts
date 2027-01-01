import { type Kysely, sql } from 'kysely';
import { IDENTITY_SCHEMA } from '../database';

export async function up(db: Kysely<unknown>): Promise<void> {
  await closeSessions(db);
  await db.schema
    .withSchema(IDENTITY_SCHEMA)
    .alterTable('session')
    // Le jeton d'identité ne sert qu'à la connexion : il n'est plus gardé.
    .dropColumn('id_token')
    // Dernière vérification du compte auprès de Keycloak.
    .addColumn('checked_at', 'timestamptz', (col) => col.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await closeSessions(db);
  await db.schema
    .withSchema(IDENTITY_SCHEMA)
    .alterTable('session')
    .dropColumn('checked_at')
    .addColumn('id_token', 'text', (col) => col.notNull())
    .execute();
}

/** Les sessions ouvertes n'ont pas de valeur pour la nouvelle colonne : chacun se reconnecte. */
async function closeSessions(db: Kysely<unknown>): Promise<void> {
  await sql`delete from ${sql.table(`${IDENTITY_SCHEMA}.session`)}`.execute(db);
}
