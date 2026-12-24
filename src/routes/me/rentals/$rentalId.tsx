import { createFileRoute } from "@tanstack/react-router";
import RentalDetailPage from "@/pages/rentals/rental-detail-page";
import { requireFeature } from "@/settings/features";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/rentals/$rentalId")({
  beforeLoad: (options) => {
    requireFeature("rentals");
    return requireAuth(options);
  },
  component: RentalDetailPage,
});
