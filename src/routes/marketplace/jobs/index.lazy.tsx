import { createLazyFileRoute } from "@tanstack/react-router";
import JobOffersPage from "@/pages/marketplace/jobs-page";

export const Route = createLazyFileRoute("/marketplace/jobs/")({
  component: JobOffersPage,
});
