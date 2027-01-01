import { Logger } from '@nestjs/common';
import type { KyselySessionStore } from '../persistence/kysely-session.store';
import { KeycloakSessions } from './keycloak-sessions';
import type { KeycloakTokenClient } from './keycloak-token.client';

const ID = 'empreinte';
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

describe('KeycloakSessions', () => {
  const store = {
    claimCheck: vi.fn(),
    findRefreshToken: vi.fn(),
    replaceRefreshToken: vi.fn(),
    deleteSession: vi.fn(),
  };
  const client = { refresh: vi.fn(), revoke: vi.fn() };
  const keycloakSessions = new KeycloakSessions(
    store as unknown as KyselySessionStore,
    client as unknown as KeycloakTokenClient,
  );
  const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue(undefined);

  beforeEach(() => {
    vi.resetAllMocks();
    warn.mockReturnValue(undefined);
    store.claimCheck.mockResolvedValue('ancien');
    store.findRefreshToken.mockResolvedValue('jeton');
    store.replaceRefreshToken.mockResolvedValue(true);
    client.refresh.mockResolvedValue('nouveau');
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  describe('vérification du compte', () => {
    it('n’appelle pas Keycloak avant 15 minutes', async () => {
      await expect(keycloakSessions.isActive(ID, minutesAgo(14))).resolves.toBe(
        true,
      );
      expect(store.claimCheck).not.toHaveBeenCalled();
    });

    it('garde le nouveau jeton d’un compte actif', async () => {
      await expect(keycloakSessions.isActive(ID, minutesAgo(16))).resolves.toBe(
        true,
      );
      expect(client.refresh).toHaveBeenCalledWith('ancien');
      expect(store.replaceRefreshToken).toHaveBeenCalledWith(ID, 'nouveau');
    });

    it('laisse passer la requête si une autre vérifie déjà', async () => {
      store.claimCheck.mockResolvedValue(undefined);

      await expect(keycloakSessions.isActive(ID, minutesAgo(16))).resolves.toBe(
        true,
      );
      expect(client.refresh).not.toHaveBeenCalled();
    });

    it('ferme la session si Keycloak refuse', async () => {
      client.refresh.mockResolvedValue(null);

      await expect(keycloakSessions.isActive(ID, minutesAgo(16))).resolves.toBe(
        false,
      );
      expect(store.deleteSession).toHaveBeenCalledWith(ID);
    });

    it('garde le MJ connecté si Keycloak est en panne', async () => {
      client.refresh.mockRejectedValue(new Error('fetch failed'));

      await expect(keycloakSessions.isActive(ID, minutesAgo(16))).resolves.toBe(
        true,
      );
      expect(store.deleteSession).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledOnce();
    });

    it('n’attend pas un Keycloak lent, mais garde son nouveau jeton', async () => {
      let answer: (token: string) => void = () => undefined;
      client.refresh.mockReturnValue(
        new Promise<string>((resolve) => {
          answer = resolve;
        }),
      );

      await expect(keycloakSessions.isActive(ID, minutesAgo(16))).resolves.toBe(
        true,
      );
      expect(store.replaceRefreshToken).not.toHaveBeenCalled();

      answer('nouveau');
      await vi.waitFor(() =>
        expect(store.replaceRefreshToken).toHaveBeenCalledWith(ID, 'nouveau'),
      );
    });

    it('révoque le nouveau jeton si le MJ s’est déconnecté entre-temps', async () => {
      store.replaceRefreshToken.mockResolvedValue(false);

      await expect(keycloakSessions.isActive(ID, minutesAgo(16))).resolves.toBe(
        false,
      );
      expect(client.revoke).toHaveBeenCalledWith('nouveau');
    });
  });

  describe('fermeture', () => {
    it('révoque le jeton gardé', async () => {
      await keycloakSessions.close(ID);

      expect(client.revoke).toHaveBeenCalledWith('jeton');
    });

    it('n’appelle pas Keycloak pour une session déjà fermée', async () => {
      store.findRefreshToken.mockResolvedValue(undefined);

      await keycloakSessions.close(ID);

      expect(client.revoke).not.toHaveBeenCalled();
    });

    it('n’empêche pas la déconnexion si Keycloak est en panne', async () => {
      client.revoke.mockRejectedValue(new Error('fetch failed'));

      await expect(keycloakSessions.close(ID)).resolves.toBeUndefined();
      expect(warn).toHaveBeenCalledOnce();
    });
  });
});
