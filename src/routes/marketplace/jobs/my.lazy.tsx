import MyJobsPage from '@pages/marketplace/my-jobs-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/jobs/my')({
  component: MyJobsPage,
});
