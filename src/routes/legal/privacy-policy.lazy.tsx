import PrivacyPolicyPage from '@/pages/legal/privacy-policy-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/legal/privacy-policy')({
  component: PrivacyPolicyPage,
});
