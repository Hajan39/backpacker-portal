import { createFileRoute } from "@tanstack/react-router";
import TravelLogDetailPage from "@/pages/travel-logs/travel-log-detail-page";

export const Route = createFileRoute("/travel-logs/$logId")({
  component: TravelLogDetailPage,
});
