import { createLazyFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import GuidesPage from "@/pages/guides/guides-page";

export const Route = createLazyFileRoute("/guides/")({
  component: GuidesPage,
  errorComponent: RouteErrorComponent,
});
