import { QueryClient } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import { createAppRouter } from './router';
// La remise à zéro d'abord : les styles suivants doivent passer après elle.
import './theme/reset.css';
import './theme/base.css';

const queryClient = new QueryClient();
const router = createAppRouter(queryClient);
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Élément #root introuvable dans index.html');
}

// Chaque page a son propre titre ; le navigateur garderait celui d'index.html, placé avant.
document.querySelector('title')?.remove();

createRoot(rootElement).render(
  <StrictMode>
    <App queryClient={queryClient} router={router} />
  </StrictMode>,
);
