import EditTravelPlanPage from "@pages/me/edit-travel-plan-page";
import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/travel/$id")({
  beforeLoad: requireAuth,
  component: EditTravelPlanPage,
});
