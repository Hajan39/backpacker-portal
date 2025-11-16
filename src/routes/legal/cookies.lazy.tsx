import CookiesPage from '@/pages/legal/cookies-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/legal/cookies')({
  component: CookiesPage,
});
