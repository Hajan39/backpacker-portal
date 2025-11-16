import { createLazyFileRoute } from "@tanstack/react-router";
import CreateTravelLogPage from "@/pages/travel-logs/create-travel-log-page";

export const Route = createLazyFileRoute("/travel-logs/create")({
  component: CreateTravelLogPage,
});
