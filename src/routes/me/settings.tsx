import { createFileRoute } from "@tanstack/react-router";
import SettingsPage from "@/pages/me/settings-page";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/settings")({
  beforeLoad: requireAuth,
  component: SettingsPage,
});
