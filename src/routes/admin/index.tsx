import { createFileRoute } from "@tanstack/react-router";
import OverviewPage from "@/pages/admin/overview-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/")({
  beforeLoad: requireAdmin,
  component: OverviewPage,
});
