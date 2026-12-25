import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import JoinTripPage from "@/pages/travel/join-trip-page";

export const Route = createFileRoute("/trip/join")({
  component: JoinTripPage,
  errorComponent: RouteErrorComponent,
});
