import { createFileRoute } from '@tanstack/react-router';
import { PartiesPage } from '../parties/parties-page';

export const Route = createFileRoute('/parties')({
  component: PartiesPage,
});
