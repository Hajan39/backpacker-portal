import JobDetailPage from '@/pages/marketplace/job-detail-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/marketplace/jobs/$jobId')({
  component: JobDetailPage,
});
