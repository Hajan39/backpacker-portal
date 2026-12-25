import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import { openGuide } from "@/pages/guides/guide-route";
import GuidesPage from "@/pages/guides/guides-page";

export const Route = createFileRoute("/$lang/guides/")({
  beforeLoad: openGuide,
  component: GuidesPage,
  errorComponent: RouteErrorComponent,
});
