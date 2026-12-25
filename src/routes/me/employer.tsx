import EmployerCheckPage from "@pages/me/employer-page";
import { createFileRoute } from "@tanstack/react-router";
import { requireFeature } from "@/settings/features";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/employer")({
  beforeLoad: (context) => {
    requireFeature("employers");
    return requireAuth(context);
  },
  component: EmployerCheckPage,
});
