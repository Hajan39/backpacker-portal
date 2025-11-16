import { createLazyFileRoute } from "@tanstack/react-router";
import EditListingPage from "@/pages/me/edit-listing-page";

export const Route = createLazyFileRoute("/me/listings/$id")({
  component: EditListingPage,
});
