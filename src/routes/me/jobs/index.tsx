import { createFileRoute } from "@tanstack/react-router";
import MyJobsPage from "@/pages/me/my-jobs-page";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/jobs/")({
  beforeLoad: requireAuth,
  component: MyJobsPage,
});
