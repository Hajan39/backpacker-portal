import { createLazyFileRoute } from "@tanstack/react-router";
import TravelLogsPage from "@/pages/travel-logs/travel-logs-page";

export const Route = createLazyFileRoute("/travel-logs/")({
  component: TravelLogsPage,
});
