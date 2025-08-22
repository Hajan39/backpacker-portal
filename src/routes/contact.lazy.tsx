import ContactPage from '@pages/contact-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/contact')({
  component: ContactPage,
});
