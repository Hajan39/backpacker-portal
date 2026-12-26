import { createFileRoute } from "@tanstack/react-router";
import SecurityPage from "@/pages/admin/security-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/security")({
  beforeLoad: requireAdmin,
  component: SecurityPage,
});
