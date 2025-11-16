import MyListingsPage from '@/pages/me/my-listings-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/me/listings/')({
  component: MyListingsPage,
});
