import UserPublicProfilePage from '@/pages/user-public-profile-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/users/$uid')({
  component: UserPublicProfilePage,
});
