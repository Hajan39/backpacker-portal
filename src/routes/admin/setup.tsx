import { createFileRoute } from "@tanstack/react-router";
import SetupPage from "@/pages/admin/setup-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/setup")({
  beforeLoad: requireAdmin,
  component: SetupPage,
});
