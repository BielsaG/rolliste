import { screen, waitFor } from '@testing-library/react';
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
});
