import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import { SpotPage } from "@/pages/stays/spot-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/stays/outdoors_/$spotId")({
  beforeLoad: () => requireFeature("stays"),
  component: SpotPage,
  errorComponent: RouteErrorComponent,
});
