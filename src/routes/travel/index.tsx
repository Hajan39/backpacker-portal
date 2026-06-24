import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import TravelPage from "@/pages/travel/travel-page";

export const Route = createFileRoute("/travel/")({
  component: TravelPage,
  errorComponent: RouteErrorComponent,
});
