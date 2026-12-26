import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";

export const Route = createFileRoute("/marketplace/jobs")({
  component: Outlet,
  errorComponent: RouteErrorComponent,
});
