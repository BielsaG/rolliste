import { AuthenticationRegistry } from '@nestjs/authentication';
import type { GetOrCreateProfile } from '../../application/get-or-create-profile';
import { KeycloakAccountResolver } from './keycloak-account.resolver';
import { LoginTokens } from './login-tokens';

describe('KeycloakAccountResolver', () => {
  const profile = {
    provider: 'keycloak',
    subject: 'kc-merlin',
    emailVerified: false,
    claims: { pseudo: 'Merlin' },
  };
  const tokens = {
    accessToken: 'acces',
    refreshToken: 'refresh',
    idToken: 'id',
  };
  const loginTokens = new LoginTokens();
  const execute = vi.fn();
  const resolver = new KeycloakAccountResolver(
    new AuthenticationRegistry(),
    { execute } as unknown as GetOrCreateProfile,
    loginTokens,
  );

  beforeEach(() => {
    execute.mockReset().mockResolvedValue({ id: 'id-profil' });
  });

  it('relie le compte à son profil et garde les deux jetons utiles', async () => {
    await loginTokens.run(async () => {
      await expect(resolver.resolveUser(profile, tokens)).resolves.toEqual({
        id: 'id-profil',
      });
      expect(loginTokens.get()).toEqual({
        refreshToken: 'refresh',
        idToken: 'id',
      });
    });
    expect(execute).toHaveBeenCalledWith({
      keycloakId: 'kc-merlin',
      pseudo: 'Merlin',
    });
  });

  it('refuse un compte sans pseudo', async () => {
    await expect(
      resolver.resolveUser({ ...profile, claims: {} }, tokens),
    ).resolves.toBeNull();
    expect(execute).not.toHaveBeenCalled();
  });

  it('signale une réponse de Keycloak sans jeton à garder', async () => {
    await expect(
      resolver.resolveUser(profile, { accessToken: 'acces' }),
    ).rejects.toThrow('jeton absent');
    expect(execute).not.toHaveBeenCalled();
  });
});
