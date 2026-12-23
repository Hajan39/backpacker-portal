import { createFileRoute } from "@tanstack/react-router";
import NearbyPage from "@/pages/nearby/nearby-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/nearby")({
  beforeLoad: () => requireFeature("nearby"),
  component: NearbyPage,
});
