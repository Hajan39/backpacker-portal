import { createLazyFileRoute } from '@tanstack/react-router';
import FAQPage from '../components/pages/faq-page';

export const Route = createLazyFileRoute('/faq')({
  component: FAQPage,
});
