import type { Generated } from 'kysely';

/** Colonnes en `snake_case` en base, converties par `CamelCasePlugin`. */
export interface ProfileTable {
  id: Generated<string>;
  keycloakId: string;
  pseudo: string;
  tag: number;
  createdAt: Generated<Date>;
  updatedAt: Generated<Date>;
}

export interface IdentityDatabase {
  profile: ProfileTable;
}
