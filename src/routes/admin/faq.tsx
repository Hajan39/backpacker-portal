import { createFileRoute } from "@tanstack/react-router";
import FaqAdminPage from "@/pages/admin/faq-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/faq")({
  beforeLoad: requireAdmin,
  component: FaqAdminPage,
});
