import FAQPage from '@/pages/info/faq-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/faq')({
  component: FAQPage,
});
