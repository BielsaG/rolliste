import {
  AuthenticationRegistry,
  OidcAccountResolver,
  type OAuthTokens,
  type OidcProfile,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { GetOrCreateProfile } from '../../application/get-or-create-profile';
import { LoginTokens } from './login-tokens';

/** Relie le compte Keycloak qui vient de se connecter à son profil, créé à la première connexion. */
@Injectable()
export class KeycloakAccountResolver extends OidcAccountResolver {
  constructor(
    registry: AuthenticationRegistry,
    private readonly getOrCreateProfile: GetOrCreateProfile,
    private readonly loginTokens: LoginTokens,
  ) {
    super();
    registry.registerHandler('oidc', this);
  }

  /** @throws Error si Keycloak n'a pas fourni les jetons à garder avec la session. */
  async resolveUser(
    { subject, claims }: OidcProfile,
    { refreshToken, idToken }: OAuthTokens,
  ): Promise<{ id: string } | null> {
    const pseudo = claims['pseudo'];
    if (typeof pseudo !== 'string') {
      return null;
    }
    if (refreshToken === undefined || idToken === undefined) {
      throw new Error('Réponse de Keycloak incomplète : jeton absent');
    }
    this.loginTokens.set({ refreshToken, idToken });
    const { id } = await this.getOrCreateProfile.execute({
      keycloakId: subject,
      pseudo,
    });
    return { id };
  }
}
