import { createFileRoute } from "@tanstack/react-router";
import FeedbackAdminPage from "@/pages/admin/feedback-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/feedback")({
  beforeLoad: requireAdmin,
  component: FeedbackAdminPage,
});
