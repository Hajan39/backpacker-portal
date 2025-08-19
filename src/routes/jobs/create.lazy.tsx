import { createLazyFileRoute } from '@tanstack/react-router';
import CreateJobPage from '../../components/pages/create-job-page';

export const Route = createLazyFileRoute('/jobs/create')({
  component: CreateJobPage,
});
