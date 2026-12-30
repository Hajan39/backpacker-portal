import { createFileRoute } from "@tanstack/react-router";
import { PrintAdminPage } from "@/pages/admin/print-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/print")({
  beforeLoad: requireAdmin,
  component: PrintAdminPage,
});
