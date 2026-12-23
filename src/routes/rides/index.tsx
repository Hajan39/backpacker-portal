import { createFileRoute } from "@tanstack/react-router";
import RidesPage from "@/pages/rides/rides-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/rides/")({
  beforeLoad: () => requireFeature("rides"),
  component: RidesPage,
});
