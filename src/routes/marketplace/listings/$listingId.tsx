import ListingDetailPage from '@/pages/marketplace/listing-detail-page';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/marketplace/listings/$listingId')({
  component: ListingDetailPage,
});
