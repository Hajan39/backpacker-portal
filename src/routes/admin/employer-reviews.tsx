import { createFileRoute } from "@tanstack/react-router";
import EmployerReviewsPage from "@/pages/admin/employer-reviews-page";
import { requireFeature } from "@/settings/features";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/employer-reviews")({
  beforeLoad: ({ location }) => {
    requireFeature("employers");
    return requireAdmin({ location });
  },
  component: EmployerReviewsPage,
});
