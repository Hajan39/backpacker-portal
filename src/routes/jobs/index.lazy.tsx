import { createLazyFileRoute } from '@tanstack/react-router';
import JobOffersPage from '../../components/pages/jobs-page';

export const Route = createLazyFileRoute('/jobs/')({
  component: JobOffersPage,
});
