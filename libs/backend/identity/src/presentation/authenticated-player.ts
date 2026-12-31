/** Joueur identifié par son jeton Keycloak. */
export interface AuthenticatedPlayer {
  /** Identifiant Keycloak (`sub` du jeton). */
  readonly keycloakId: string;
  readonly pseudo: string;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthenticatedPlayer;
  }
}
