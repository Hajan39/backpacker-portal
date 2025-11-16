import HelpPage from '@/pages/info/help-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/info/help')({
  component: HelpPage,
});
