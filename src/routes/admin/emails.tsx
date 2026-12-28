import { createFileRoute } from "@tanstack/react-router";
import EmailsPage from "@/pages/admin/emails-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/emails")({
  beforeLoad: requireAdmin,
  component: EmailsPage,
});
