import CreateListingPage from '@/pages/me/create-listing-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/me/listings/create')({
  component: CreateListingPage,
});

