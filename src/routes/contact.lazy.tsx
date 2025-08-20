import { createLazyFileRoute } from '@tanstack/react-router';
import ContactPage from '../components/pages/contact-page';

export const Route = createLazyFileRoute('/contact')({
  component: ContactPage,
});
