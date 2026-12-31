import { CamelCasePlugin, Kysely, PostgresDialect } from 'kysely';
import type { Pool } from 'pg';
import type { IdentityDatabase } from './types';

/** Schéma PostgreSQL du module : ses tables et le suivi de ses migrations. */
export const IDENTITY_SCHEMA = 'identity';

/** La connexion appartient à l'API, qui la ferme : ne pas appeler `destroy()` ici. */
export function createDatabase(pool: Pool): Kysely<IdentityDatabase> {
  return new Kysely<IdentityDatabase>({
    dialect: new PostgresDialect({ pool }),
    plugins: [new CamelCasePlugin({ maintainNestedObjectKeys: true })],
  }).withSchema(IDENTITY_SCHEMA);
}
