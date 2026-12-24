import { createFileRoute } from "@tanstack/react-router";
import ListingsPage from "@/pages/marketplace/listings-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/marketplace/rentals")({
  beforeLoad: () => requireFeature("rentals"),
  component: () => <ListingsPage key="rent" mode="rent" />,
});
