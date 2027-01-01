import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import type { AuthenticatedPlayer } from '../../presentation/authenticated-player';

/** Accepte le cookie de session du site MJ sur les routes protégées. */
@Injectable()
export class WebSessionProvider extends SessionCookieProvider<AuthenticatedPlayer> {
  constructor(registry: AuthenticationRegistry) {
    super();
    // Après le jeton du mobile, d'ordre 0.
    registry.registerProvider(this, { order: 1 });
  }

  protected validate({ extra }: SessionRecord): AuthenticatedPlayer | null {
    return extra?.player ?? null;
  }
}
