import MyApplicationsPage from "@pages/me/my-applications-page";
import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/applications")({
  beforeLoad: requireAuth,
  component: MyApplicationsPage,
});
