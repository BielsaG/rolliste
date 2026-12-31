import type { MigrationProvider } from 'kysely/migration';
import { IDENTITY_SCHEMA } from './database';
import * as createProfile from './migrations/20261221-2130-create-profile';

/** Migrations du module, suivies dans son schéma. Listées ici : l'API, empaquetée, ne lit pas de dossier. */
export const identityMigrations: {
  readonly schema: string;
  readonly provider: MigrationProvider;
} = {
  schema: IDENTITY_SCHEMA,
  provider: {
    getMigrations: () =>
      Promise.resolve({
        '20261221-2130-create-profile': createProfile,
      }),
  },
};
