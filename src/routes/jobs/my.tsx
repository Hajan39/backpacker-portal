import { createFileRoute } from '@tanstack/react-router';
import MyJobsPage from '../../components/pages/my-jobs-page';

export const Route = createFileRoute('/jobs/my')({
  component: MyJobsPage,
});
