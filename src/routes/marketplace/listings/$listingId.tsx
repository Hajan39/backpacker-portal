import { createFileRoute } from "@tanstack/react-router";
import ListingDetailPage from "@/pages/marketplace/listing-detail-page";

export const Route = createFileRoute("/marketplace/listings/$listingId")({
  component: ListingDetailPage,
});
