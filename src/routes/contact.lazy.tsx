import ContactPage from '@/pages/info/contact-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/contact')({
  component: ContactPage,
});
