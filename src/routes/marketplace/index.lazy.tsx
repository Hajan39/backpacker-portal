import { createLazyFileRoute } from "@tanstack/react-router";
import MarketplaceIndexPage from "@/pages/marketplace/marketplace-index-page";

export const Route = createLazyFileRoute("/marketplace/")({
  component: MarketplaceIndexPage,
});
