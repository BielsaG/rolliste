import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { App } from '../src/app';
import { createAppRouter } from '../src/router';

describe('Accueil', () => {
  it('affiche le nom « Rolliste » sur la route /', async () => {
    const queryClient = new QueryClient();
    const router = createAppRouter(
      queryClient,
      createMemoryHistory({ initialEntries: ['/'] }),
    );

    render(<App queryClient={queryClient} router={router} />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rolliste' }),
    ).toBeTruthy();
  });
});
