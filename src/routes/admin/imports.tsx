import { createFileRoute } from "@tanstack/react-router";
import ImportedJobsPage from "@/pages/admin/imported-jobs-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/imports")({
  beforeLoad: requireAdmin,
  component: ImportedJobsPage,
});
