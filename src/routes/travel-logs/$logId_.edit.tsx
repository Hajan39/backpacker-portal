import { createFileRoute } from "@tanstack/react-router";
import EditTravelLogPage from "@/pages/travel-logs/edit-travel-log-page";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/travel-logs/$logId_/edit")({
  beforeLoad: requireAuth,
  component: EditTravelLogPage,
});
