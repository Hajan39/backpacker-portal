import { createLazyFileRoute } from "@tanstack/react-router";
import CreateJobPage from "@/pages/me/create-job-page";

export const Route = createLazyFileRoute("/me/jobs/create")({
  component: CreateJobPage,
});
