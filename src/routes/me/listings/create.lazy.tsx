import { createLazyFileRoute } from "@tanstack/react-router";
import CreateListingPage from "@/pages/me/create-listing-page";

export const Route = createLazyFileRoute("/me/listings/create")({
  component: CreateListingPage,
});
