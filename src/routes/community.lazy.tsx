import { createLazyFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import CommunityPage from "@/pages/community-page";

export const Route = createLazyFileRoute("/community")({
  component: CommunityPage,
  errorComponent: RouteErrorComponent,
});
