import CreateTravelPlanPage from "@pages/me/create-travel-plan-page";
import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/travel/create")({
  beforeLoad: requireAuth,
  component: CreateTravelPlanPage,
});
