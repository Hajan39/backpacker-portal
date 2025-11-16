import MessagesPage from '@/pages/me/messages-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/me/messages')({
  component: MessagesPage,
});
