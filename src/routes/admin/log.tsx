import { createFileRoute } from "@tanstack/react-router";
import LogPage from "@/pages/admin/log-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/log")({
  beforeLoad: requireAdmin,
  component: LogPage,
});
