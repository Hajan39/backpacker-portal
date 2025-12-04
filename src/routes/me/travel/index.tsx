import { createFileRoute } from "@tanstack/react-router";
import MyTravelPlansPage from "@/pages/me/my-travel-plans-page";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/travel/")({
  beforeLoad: requireAuth,
  component: MyTravelPlansPage,
});
