import TermsOfServicePage from '@/pages/legal/terms-of-service-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/legal/terms-of-service')({
  component: TermsOfServicePage,
});
