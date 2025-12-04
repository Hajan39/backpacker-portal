import { createFileRoute } from "@tanstack/react-router";
import ProfilePage from "@/pages/me/profile-page";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/profile")({
  beforeLoad: requireAuth,
  component: ProfilePage,
});
