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

export interface SessionTable {
  /** Empreinte du numéro de session. */
  id: string;
  profileId: string;
  /** Chiffré. */
  refreshToken: string;
  createdAt: Date;
  lastActiveAt: Date;
  /** Dernière vérification du compte auprès de Keycloak. */
  checkedAt: Date;
  expiresAt: Date;
}

export interface LoginAttemptTable {
  state: string;
  provider: string;
  codeVerifier: string;
  nonce: string | null;
  createdAt: Date;
  expiresAt: Date;
}

export interface IdentityDatabase {
  profile: ProfileTable;
  session: SessionTable;
  loginAttempt: LoginAttemptTable;
}
