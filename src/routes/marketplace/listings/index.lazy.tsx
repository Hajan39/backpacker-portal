import ListingsPage from '@/pages/marketplace/listings-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/marketplace/listings/')({
  component: ListingsPage,
});
