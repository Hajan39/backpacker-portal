import EditListingPage from '@/pages/me/edit-listing-page';
import { createLazyFileRoute } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/me/listings/$id')({
  component: EditListingPage,
});
