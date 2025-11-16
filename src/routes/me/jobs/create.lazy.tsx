import CreateJobPage from '@/pages/me/create-job-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/me/jobs/create')({
  component: CreateJobPage,
});
