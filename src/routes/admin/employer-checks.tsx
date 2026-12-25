import { createFileRoute } from "@tanstack/react-router";
import EmployerChecksPage from "@/pages/admin/employer-checks-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/employer-checks")({
  beforeLoad: requireAdmin,
  component: EmployerChecksPage,
});
