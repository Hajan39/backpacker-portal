import { createLazyFileRoute } from "@tanstack/react-router";
import ListingsPage from "@/pages/marketplace/listings-page";

export const Route = createLazyFileRoute("/marketplace/listings/")({
  component: () => <ListingsPage key="sale" />,
});
