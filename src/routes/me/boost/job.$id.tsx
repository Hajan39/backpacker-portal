import { createFileRoute } from "@tanstack/react-router";
import { JobBoostPage } from "@/pages/me/job-boost-page";
import { requireAuth } from "@/utils/auth-guards";
import { validateBack } from "@/utils/boost-back";

export const Route = createFileRoute("/me/boost/job/$id")({
  beforeLoad: requireAuth,
  validateSearch: validateBack,
  component: JobBoostPage,
});
