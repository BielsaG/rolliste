import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { AuthenticatedPlayer } from '@rolliste/identity';
import type { Env } from '../config/env';

/** Destinataire attendu des jetons (client `rolliste-api` de Keycloak). */
export const API_AUDIENCE = 'rolliste-api';

/** Vérifie les jetons émis par Keycloak avec les clés publiques du realm (ADR 0014). */
@Injectable()
export class KeycloakJwtProvider extends JwtBearerProvider<AuthenticatedPlayer> {
  constructor(
    config: ConfigService<Env, true>,
    registry: AuthenticationRegistry,
  ) {
    const issuer = config.get('KEYCLOAK_ISSUER_URL', { infer: true });
    super({
      jwks: `${issuer}/protocol/openid-connect/certs`,
      issuer,
      audience: API_AUDIENCE,
      // Horloge de Keycloak légèrement décalée de celle de l'API.
      clockTolerance: '30s',
    });
    registry.registerProvider(this);
  }

  protected validate({ sub, pseudo }: JwtClaims): AuthenticatedPlayer | null {
    if (typeof sub !== 'string' || typeof pseudo !== 'string') {
      return null;
    }
    return { keycloakId: sub, pseudo };
  }
}
