import { createFileRoute } from "@tanstack/react-router";
import RideDetailPage from "@/pages/rides/ride-detail-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/rides/$rideId")({
  beforeLoad: () => requireFeature("rides"),
  component: RideDetailPage,
});
