import InvitePage from "@pages/me/invite-page";
import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/invite")({
  beforeLoad: requireAuth,
  component: InvitePage,
});
