import MyJobsPage from '@/pages/me/my-jobs-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/me/jobs/')({
  component: MyJobsPage,
});
