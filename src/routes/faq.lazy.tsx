import FAQPage from '@pages/faq-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/faq')({
  component: FAQPage,
});
