import { createFileRoute } from "@tanstack/react-router";
import SeoPage from "@/pages/admin/seo-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/seo")({
  beforeLoad: requireAdmin,
  component: SeoPage,
});
