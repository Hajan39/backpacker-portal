import { createFileRoute } from "@tanstack/react-router";
import MembersPage from "@/pages/admin/members-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/members/")({
  beforeLoad: requireAdmin,
  component: MembersPage,
});
