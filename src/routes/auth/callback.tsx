import AuthCallbackPage from '@/pages/auth/auth-callback-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/auth/callback')({
  component: AuthCallbackPage,
});
