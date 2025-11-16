import ProfilePage from '@/pages/me/profile-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/me/profile')({
  component: ProfilePage,
});
