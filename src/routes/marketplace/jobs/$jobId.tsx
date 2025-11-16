import { createFileRoute } from "@tanstack/react-router";
import JobDetailPage from "@/pages/marketplace/job-detail-page";

export const Route = createFileRoute("/marketplace/jobs/$jobId")({
  component: JobDetailPage,
});
