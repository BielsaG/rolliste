import type { Kysely } from 'kysely';
import { IDENTITY_SCHEMA } from '../database';

export async function up(db: Kysely<unknown>): Promise<void> {
  const schema = db.schema.withSchema(IDENTITY_SCHEMA);

  await schema
    .createTable('session')
    // Empreinte SHA-256 du numéro de session : le numéro lui-même n'est jamais enregistré.
    .addColumn('id', 'text', (col) => col.primaryKey())
    .addColumn('profile_id', 'uuid', (col) =>
      col.notNull().references('profile.id').onDelete('cascade'),
    )
    // Jetons de Keycloak, chiffrés par l'API.
    .addColumn('refresh_token', 'text', (col) => col.notNull())
    .addColumn('id_token', 'text', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull())
    .addColumn('last_active_at', 'timestamptz', (col) => col.notNull())
    .addColumn('expires_at', 'timestamptz', (col) => col.notNull())
    .execute();
  await schema
    .createIndex('session_profile_id_idx')
    .on('session')
    .column('profile_id')
    .execute();
  await schema
    .createIndex('session_expires_at_idx')
    .on('session')
    .column('expires_at')
    .execute();

  await schema
    .createTable('login_attempt')
    .addColumn('state', 'text', (col) => col.primaryKey())
    .addColumn('provider', 'text', (col) => col.notNull())
    .addColumn('code_verifier', 'text', (col) => col.notNull())
    .addColumn('nonce', 'text')
    .addColumn('created_at', 'timestamptz', (col) => col.notNull())
    .addColumn('expires_at', 'timestamptz', (col) => col.notNull())
    .execute();
  await schema
    .createIndex('login_attempt_expires_at_idx')
    .on('login_attempt')
    .column('expires_at')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  const schema = db.schema.withSchema(IDENTITY_SCHEMA);
  await schema.dropTable('login_attempt').execute();
  await schema.dropTable('session').execute();
}
