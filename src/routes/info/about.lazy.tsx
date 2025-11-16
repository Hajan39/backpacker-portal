import AboutPage from '@/pages/info/about-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/info/about')({
  component: AboutPage,
});
