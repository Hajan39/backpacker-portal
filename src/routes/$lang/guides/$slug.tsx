import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import GuidePage from "@/pages/guides/guide-page";
import { openGuide } from "@/pages/guides/guide-route";

export const Route = createFileRoute("/$lang/guides/$slug")({
  beforeLoad: openGuide,
  component: GuidePage,
  errorComponent: RouteErrorComponent,
});
