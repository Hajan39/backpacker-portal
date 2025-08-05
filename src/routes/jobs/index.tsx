import { createFileRoute } from '@tanstack/react-router';
import JobOffersPage from '../../components/pages/jobs-page';

export const Route = createFileRoute('/jobs/')({
  component: JobOffersPage,
});
