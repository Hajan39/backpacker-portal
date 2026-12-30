import { createFileRoute } from "@tanstack/react-router";
import AdsAdminPage from "@/pages/admin/ads-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/ads")({
  beforeLoad: requireAdmin,
  component: AdsAdminPage,
});
