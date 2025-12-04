import { createFileRoute } from "@tanstack/react-router";
import NotificationsPage from "@/pages/me/notifications-page";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/notifications")({
  beforeLoad: requireAuth,
  component: NotificationsPage,
});
