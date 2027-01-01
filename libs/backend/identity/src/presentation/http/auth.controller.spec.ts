import type { OidcService } from '@nestjs/authentication';
import { BadRequestException, Logger } from '@nestjs/common';
import type { IdentityModuleOptions } from '../../identity.module-definition';
import { LoginTokens } from '../../infrastructure/session/login-tokens';
import { AuthController } from './auth.controller';

const KEYCLOAK_URL = 'http://localhost:8080/auth?state=abc';
const FAILURE_URL = 'http://localhost:5173/?error=login';

describe('AuthController', () => {
  const loginTokens = new LoginTokens();
  const start = vi.fn();
  const finish = vi.fn();
  const controller = new AuthController(
    { start, finish } as unknown as OidcService,
    loginTokens,
    { webUrl: 'http://localhost:5173' } as IdentityModuleOptions,
  );
  const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue(undefined);
  const error = vi.spyOn(Logger.prototype, 'error').mockReturnValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it('envoie vers la page de connexion de Keycloak', async () => {
    start.mockResolvedValue({ url: KEYCLOAK_URL, cookies: [] });

    await expect(controller.login()).resolves.toEqual({ url: KEYCLOAK_URL });
    expect(start).toHaveBeenCalledWith('keycloak');
  });

  it('ouvre directement la page d’inscription', async () => {
    start.mockResolvedValue({ url: KEYCLOAK_URL, cookies: [] });
    type Mode = Parameters<AuthController['login']>[0];

    await expect(controller.login('register' as Mode)).resolves.toEqual({
      url: `${KEYCLOAK_URL}&prompt=create`,
    });
  });

  it('revient vers le site si la connexion ne peut pas commencer', async () => {
    start.mockRejectedValue(new Error('Keycloak injoignable'));

    await expect(controller.login()).resolves.toEqual({ url: FAILURE_URL });
    expect(error).toHaveBeenCalledOnce();
  });

  it('termine la connexion dans son propre contexte de jetons', async () => {
    const tokens = { refreshToken: 'refresh', idToken: 'id' };
    finish.mockImplementation(async () => {
      loginTokens.set(tokens);
      expect(loginTokens.get()).toEqual(tokens);
      return { url: 'http://localhost:5173', cookies: [] };
    });
    const query = { code: 'code', state: 'abc' };

    await expect(controller.callback(query)).resolves.toEqual({
      url: 'http://localhost:5173',
    });
    expect(finish).toHaveBeenCalledWith('keycloak', query);
  });

  it('revient vers le site, sans détail technique, si le retour est refusé', async () => {
    finish.mockRejectedValue(new BadRequestException('state mismatch'));

    await expect(controller.callback({})).resolves.toEqual({
      url: FAILURE_URL,
    });
    expect(warn).toHaveBeenCalledWith('Connexion refusée : state mismatch');
    expect(error).not.toHaveBeenCalled();
  });

  it('indique seulement si une session est ouverte', () => {
    const player = { keycloakId: 'id-keycloak', pseudo: 'Merlin' };

    expect(controller.session(player)).toEqual({ connected: true });
    expect(controller.session(null)).toEqual({ connected: false });
  });
});
