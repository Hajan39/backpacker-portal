import { createFileRoute } from '@tanstack/react-router';
import CreateJobPage from '../../components/pages/create-job-page';

export const Route = createFileRoute('/jobs/create')({
  component: CreateJobPage,
});
