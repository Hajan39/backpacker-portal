import { createFileRoute } from "@tanstack/react-router";
import RideNewPage from "@/pages/rides/ride-new-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/rides/new")({
  beforeLoad: () => requireFeature("rides"),
  component: RideNewPage,
});
