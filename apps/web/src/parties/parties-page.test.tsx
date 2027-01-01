import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderApp, stubSession } from '../../tests/render-app';
import { sessionQuery } from '../session/session-query';

describe('Mes parties', () => {
  it('renvoie le visiteur vers l’accueil', async () => {
    stubSession({ connected: false });

    const { router } = renderApp('/parties');

    await screen.findByRole('link', { name: 'Se connecter' });
    expect(router.state.location.pathname).toBe('/');
  });

  it('garde le MJ connecté sur la page pendant une coupure passagère', async () => {
    const fetch = stubSession({ connected: true });
    const { queryClient } = renderApp('/parties');
    await screen.findByRole('heading', { name: 'Mes parties' });

    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    await queryClient.refetchQueries(sessionQuery);

    await waitFor(() =>
      expect(queryClient.getQueryState(sessionQuery.queryKey)?.status).toBe(
        'error',
      ),
    );
    expect(screen.getByRole('heading', { name: 'Mes parties' })).toBeTruthy();
  });

  it('Cas passant – déconnexion MJ', async () => {
    const fetch = stubSession({ connected: true });
    renderApp('/parties');
    const button = await screen.findByRole('button', {
      name: 'Se déconnecter',
    });
    // L'API accepte la déconnexion, puis indique que la session est fermée.
    fetch
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValue(Response.json({ connected: false }));

    fireEvent.click(button);

    await screen.findByRole('link', { name: 'Se connecter' });
    expect(fetch).toHaveBeenCalledWith(
      '/api/v1/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('invite à réessayer une déconnexion qui n’a pas abouti', async () => {
    const fetch = stubSession({ connected: true });
    renderApp('/parties');
    const button = await screen.findByRole('button', {
      name: 'Se déconnecter',
    });

    fetch.mockResolvedValue(new Response(null, { status: 500 }));
    fireEvent.click(button);

    expect((await screen.findByRole('alert')).textContent).toBe(
      'La déconnexion n’a pas abouti, réessayez.',
    );
    expect(screen.getByRole('heading', { name: 'Mes parties' })).toBeTruthy();
  });
});
