import { createFileRoute, notFound } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import GuidePage from "@/pages/guides/guide-page";

export const Route = createFileRoute("/guides/$slug")({
  loader: async ({ params }) => {
    const { findGuide } = await import("../../../api/_guides");
    if (!findGuide(params.slug)) {
      throw notFound();
    }
  },
  component: GuidePage,
  errorComponent: RouteErrorComponent,
});
