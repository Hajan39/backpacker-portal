import { createFileRoute } from "@tanstack/react-router";
import BoostsPage from "@/pages/admin/boosts-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/boosts")({
  beforeLoad: requireAdmin,
  component: BoostsPage,
});
