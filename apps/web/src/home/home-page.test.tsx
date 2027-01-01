import { fireEvent, screen } from '@testing-library/react';
import { renderApp, stubSession } from '../../tests/render-app';
import { sessionMarker } from '../session/session-marker';

describe('Accueil du site MJ', () => {
  afterEach(() => {
    sessionStorage.clear();
  });

  it('propose au visiteur de se connecter par l’API', async () => {
    stubSession({ connected: false });

    renderApp('/');

    const link = await screen.findByRole('link', { name: 'Se connecter' });
    expect(link.getAttribute('href')).toBe('/api/v1/auth/login');
    expect(screen.getByRole('heading', { name: 'Rolliste' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('propose au visiteur de créer un compte par l’API', async () => {
    stubSession({ connected: false });

    renderApp('/');

    const link = await screen.findByRole('link', { name: 'Créer un compte' });
    expect(link.getAttribute('href')).toBe('/api/v1/auth/login?mode=register');
  });

  it('Cas passant – connexion MJ réussie', async () => {
    stubSession({ connected: true });

    const { router } = renderApp('/');

    expect(
      await screen.findByRole('heading', { name: 'Mes parties' }),
    ).toBeTruthy();
    expect(router.state.location.pathname).toBe('/parties');
  });

  it('invite à réessayer après une connexion qui n’a pas abouti', async () => {
    stubSession({ connected: false });

    renderApp('/?error=login');

    expect((await screen.findByRole('alert')).textContent).toBe(
      'La connexion n’a pas abouti, réessayez.',
    );
    expect(screen.getByRole('link', { name: 'Se connecter' })).toBeTruthy();
  });

  it('n’affiche que l’échec de la connexion après une session expirée', async () => {
    sessionMarker.set();
    stubSession({ connected: false });

    renderApp('/?error=login');

    expect((await screen.findByRole('alert')).textContent).toBe(
      'La connexion n’a pas abouti, réessayez.',
    );
  });

  it('ignore une erreur inconnue dans l’adresse', async () => {
    stubSession({ connected: false });

    renderApp('/?error=autre');

    await screen.findByRole('link', { name: 'Se connecter' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Cas non passant – site MJ sans service', async () => {
    const fetch = stubSession(new TypeError('Failed to fetch'));
    renderApp('/');
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Rolliste ne répond pas.',
    );

    fetch.mockResolvedValue(Response.json({ connected: false }));
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(
      await screen.findByRole('link', { name: 'Se connecter' }),
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['une erreur', new Response(null, { status: 500 })],
    ['autre chose qu’une session', Response.json({ autre: true })],
  ])('considère Rolliste injoignable si l’API renvoie %s', async (_, reply) => {
    stubSession(reply);

    renderApp('/');

    expect(
      await screen.findByRole('button', { name: 'Réessayer' }),
    ).toBeTruthy();
  });
});
