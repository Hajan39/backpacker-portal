import { createLazyFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import CarSalePage from "@/pages/tools/car-sale-page";

export const Route = createLazyFileRoute("/tools/car-sale")({
  component: CarSalePage,
  errorComponent: RouteErrorComponent,
});
