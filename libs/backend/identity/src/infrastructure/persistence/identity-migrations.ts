import type { MigrationProvider } from 'kysely/migration';
import { IDENTITY_SCHEMA } from './database';
import * as createProfile from './migrations/20261221-2130-create-profile';
import * as createSession from './migrations/20270101-1600-create-session';
import * as checkSessionAccount from './migrations/20270101-2030-check-session-account';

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
        '20270101-1600-create-session': createSession,
        '20270101-2030-check-session-account': checkSessionAccount,
      }),
  },
};
