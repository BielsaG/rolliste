import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KEYCLOAK_PROVIDER } from '@rolliste/identity';
import type { Env } from '../config/env';
import { KeycloakJwtProvider } from './keycloak-jwt.provider';

/** Client Keycloak du site MJ. */
export const WEB_CLIENT_ID = 'rolliste-web';

/** `__Host-Http-` : cookie posé par l'API seulement, jamais par un autre site ni par du JavaScript. */
export const SESSION_COOKIE = '__Host-Http-sid';

/**
 * Toutes les routes exigent un jeton (mobile) ou une session (site MJ), sauf celles marquées `@Public()`.
 * Durées et protections : ADR 0018.
 */
@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const webUrl = config.get('WEB_URL', { infer: true });
        return {
          session: {
            cookieName: SESSION_COOKIE,
            cookie: { sameSite: 'strict' },
            absoluteTtl: '7d',
            idleTtl: '1d',
            trustedOrigins: [new URL(webUrl).origin],
          },
          oidc: {
            callbackUrl: new URL(
              '/api/v1/auth/callback',
              config.get('API_URL', { infer: true }),
            ).href,
            redirectAfterLogin: webUrl,
            transactionTtl: '10m',
            providers: {
              [KEYCLOAK_PROVIDER]: {
                issuer: config.get('KEYCLOAK_ISSUER_URL', { infer: true }),
                clientId: WEB_CLIENT_ID,
                clientSecret: config.get('KEYCLOAK_WEB_CLIENT_SECRET', {
                  infer: true,
                }),
                scopes: ['openid'],
              },
            },
          },
        };
      },
    }),
  ],
  providers: [KeycloakJwtProvider],
})
export class AuthModule {}
