import ProfilePage from '@/pages/user/profile-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/user/profile')({
  component: ProfilePage,
});
