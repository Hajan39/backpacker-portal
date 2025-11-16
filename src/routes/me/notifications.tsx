import { createFileRoute } from "@tanstack/react-router";
import NotificationsPage from "@/pages/me/notifications-page";

export const Route = createFileRoute("/me/notifications")({
  component: NotificationsPage,
});
