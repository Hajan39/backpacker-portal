import CommunityPage from '@/pages/community-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/community')({
  component: CommunityPage,
});
