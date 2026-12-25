import { createFileRoute } from "@tanstack/react-router";
import ReportsPage from "@/pages/admin/reports-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/reports")({
  beforeLoad: requireAdmin,
  component: ReportsPage,
});
