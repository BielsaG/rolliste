import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  component: HomePage,
});

/** Écran d'accueil provisoire. */
function HomePage() {
  return (
    <main>
      <h1>Rolliste</h1>
    </main>
  );
}
