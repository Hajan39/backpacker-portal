import { createFileRoute } from "@tanstack/react-router";
import ApprovalsPage from "@/pages/admin/approvals-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/approvals")({
  beforeLoad: requireAdmin,
  component: ApprovalsPage,
});
