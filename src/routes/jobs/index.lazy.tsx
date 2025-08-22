import JobOffersPage from '@pages/jobs-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/jobs/')({
  component: JobOffersPage,
});
