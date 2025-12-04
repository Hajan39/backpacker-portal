import { createFileRoute } from "@tanstack/react-router";
import EditJobPage from "@/pages/me/edit-job-page";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/jobs/$id")({
  beforeLoad: requireAuth,
  component: EditJobPage,
});
