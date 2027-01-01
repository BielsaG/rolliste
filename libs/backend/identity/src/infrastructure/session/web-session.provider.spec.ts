import {
  AuthenticationRegistry,
  type SessionRecord,
} from '@nestjs/authentication';
import type { KeycloakSessions } from './keycloak-sessions';
import { WebSessionProvider } from './web-session.provider';

describe('WebSessionProvider', () => {
  const isActive = vi.fn();
  const provider = new WebSessionProvider(new AuthenticationRegistry(), {
    isActive,
  } as unknown as KeycloakSessions);
  const session: SessionRecord = {
    id: 'empreinte',
    userId: 'id-profil',
    createdAt: new Date(),
    lastActiveAt: new Date(),
    expiresAt: new Date(),
  };

  const extra = {
    player: { keycloakId: 'kc-merlin', pseudo: 'Merlin' },
    checkedAt: new Date(),
  };

  it('reconnaît le MJ lu avec sa session', async () => {
    isActive.mockResolvedValue(true);

    await expect(provider['validate']({ ...session, extra })).resolves.toEqual(
      extra.player,
    );
    expect(isActive).toHaveBeenCalledWith('empreinte', extra.checkedAt);
  });

  it('refuse un compte que Keycloak n’accepte plus', async () => {
    isActive.mockResolvedValue(false);

    await expect(
      provider['validate']({ ...session, extra }),
    ).resolves.toBeNull();
  });

  it('refuse une session sans joueur', async () => {
    await expect(provider['validate'](session)).resolves.toBeNull();
  });
});
