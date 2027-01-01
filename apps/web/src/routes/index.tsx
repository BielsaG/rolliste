import { createFileRoute } from '@tanstack/react-router';
import { HomePage } from '../home/home-page';

export const Route = createFileRoute('/')({
  // `?error=login` : ajouté par l'API quand la connexion échoue.
  validateSearch: (search): { error?: 'login' } =>
    search['error'] === 'login' ? { error: 'login' } : {},
  component: HomeRoute,
});

function HomeRoute() {
  const { error } = Route.useSearch();
  return <HomePage loginFailed={error === 'login'} />;
}
