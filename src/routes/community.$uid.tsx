import CommunityProfilePage from '@/pages/community-profile-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/community/$uid')({
  component: CommunityProfilePage,
});
