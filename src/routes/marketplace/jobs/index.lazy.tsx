import JobOffersPage from '@/pages/marketplace/jobs-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/jobs/')({
  component: JobOffersPage,
});
