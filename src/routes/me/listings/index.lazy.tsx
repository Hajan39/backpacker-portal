import { createLazyFileRoute } from "@tanstack/react-router";
import MyListingsPage from "@/pages/me/my-listings-page";

export const Route = createLazyFileRoute("/me/listings/")({
  component: MyListingsPage,
});
