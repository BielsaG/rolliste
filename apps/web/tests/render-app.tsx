import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { App } from '../src/app';
import { createAppRouter } from '../src/router';

/** Remplace la réponse de l'API sur la session ; une erreur simule une API injoignable. */
export function stubSession(reply: { connected: boolean } | Response | Error) {
  const fetch = vi.fn<typeof globalThis.fetch>();
  if (reply instanceof Error) {
    fetch.mockRejectedValue(reply);
  } else {
    fetch.mockResolvedValue(
      reply instanceof Response ? reply : Response.json(reply),
    );
  }
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

/** Affiche le site à l'adresse donnée. */
export function renderApp(path: string) {
  const queryClient = new QueryClient();
  const router = createAppRouter(
    queryClient,
    createMemoryHistory({ initialEntries: [path] }),
  );
  render(<App queryClient={queryClient} router={router} />);
  return { queryClient, router };
}
