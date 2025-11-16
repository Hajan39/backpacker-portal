import { createFileRoute } from "@tanstack/react-router";
import TravelPlanDetailPage from "@/pages/travel/travel-plan-detail-page";

export const Route = createFileRoute("/travel/$planId")({
  component: TravelPlanDetailPage,
});
