import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import type { AuthenticatedPlayer } from '../../presentation/authenticated-player';
import { KeycloakSessions } from './keycloak-sessions';

/** Accepte le cookie de session du site MJ sur les routes protégées. */
@Injectable()
export class WebSessionProvider extends SessionCookieProvider<AuthenticatedPlayer> {
  constructor(
    registry: AuthenticationRegistry,
    private readonly keycloakSessions: KeycloakSessions,
  ) {
    super();
    // Après le jeton du mobile, d'ordre 0.
    registry.registerProvider(this, { order: 1 });
  }

  protected async validate({
    id,
    extra,
  }: SessionRecord): Promise<AuthenticatedPlayer | null> {
    if (extra === undefined) {
      return null;
    }
    const isActive = await this.keycloakSessions.isActive(id, extra.checkedAt);
    return isActive ? extra.player : null;
  }
}
