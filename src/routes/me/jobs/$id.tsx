import EditJobPage from '@/pages/me/edit-job-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/me/jobs/$id')({
  component: EditJobPage,
});
