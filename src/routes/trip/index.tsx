import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import SharedTripPage from "@/pages/travel/shared-trip-page";

export const Route = createFileRoute("/trip/")({
  component: SharedTripPage,
  errorComponent: RouteErrorComponent,
});
