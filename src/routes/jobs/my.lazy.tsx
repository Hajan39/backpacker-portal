import { createLazyFileRoute } from '@tanstack/react-router';
import MyJobsPage from '../../components/pages/my-jobs-page';

export const Route = createLazyFileRoute('/jobs/my')({
  component: MyJobsPage,
});
