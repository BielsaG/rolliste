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

  it('signale une réponse de Keycloak sans jeton à garder', async () => {
    const execute = vi.fn();
    const resolver = new KeycloakAccountResolver(
      new AuthenticationRegistry(),
      { execute } as unknown as GetOrCreateProfile,
      new LoginTokens(),
    );

    await expect(
      resolver.resolveUser(profile, { accessToken: 'acces' }),
    ).rejects.toThrow('jeton absent');
    expect(execute).not.toHaveBeenCalled();
  });
});
