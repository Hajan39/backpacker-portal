import EditJobPage from '@components/pages/marketplace/edit-job-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/marketplace/jobs_/$jobId/edit')({
  component: EditJobPage,
});
