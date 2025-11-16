import { createFileRoute } from "@tanstack/react-router";
import MyJobsPage from "@/pages/me/my-jobs-page";

export const Route = createFileRoute("/me/jobs/")({
  component: MyJobsPage,
});
