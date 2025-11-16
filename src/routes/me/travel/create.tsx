import CreateTravelPlanPage from "@pages/me/create-travel-plan-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/me/travel/create")({
  component: CreateTravelPlanPage,
});
