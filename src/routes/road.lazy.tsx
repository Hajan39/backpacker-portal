import { createLazyFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import RoadPage from "@/pages/road/road-page";

export const Route = createLazyFileRoute("/road")({
  component: RoadPage,
  errorComponent: RouteErrorComponent,
});
