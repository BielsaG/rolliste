/** Joueur ou MJ connecté, par son jeton Keycloak (mobile) ou son cookie de session (site). */
export interface AuthenticatedPlayer {
  /** Identifiant Keycloak (`sub` du jeton). */
  readonly keycloakId: string;
  readonly pseudo: string;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthenticatedPlayer;
    /** Lu en même temps que la session. */
    sessionExtra: {
      readonly player: AuthenticatedPlayer;
      /** Dernière vérification du compte auprès de Keycloak. */
      readonly checkedAt: Date;
    };
  }
}
