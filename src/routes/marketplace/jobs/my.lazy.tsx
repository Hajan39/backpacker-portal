import MyJobsPage from '@pages/my-jobs-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/jobs/my')({
  component: MyJobsPage,
});
