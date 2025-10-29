import { createFileRoute } from '@tanstack/react-router'
import EditJobPage from '@/components/pages/marketplace/edit-job-page'

export const Route = createFileRoute('/me/jobs/$id')({
  component: EditJobPage,
});
