import CreateJobPage from '@pages/marketplace/create-job-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/jobs/create')({
  component: CreateJobPage,
});
