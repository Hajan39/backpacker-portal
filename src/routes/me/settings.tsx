import { createFileRoute } from "@tanstack/react-router";
import SettingsPage from "@/pages/me/settings-page";

export const Route = createFileRoute("/me/settings")({
  component: SettingsPage,
});
