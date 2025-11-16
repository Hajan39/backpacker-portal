import NotificationsPage from '@/pages/me/notifications-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/me/notifications')({
  component: NotificationsPage,
});
