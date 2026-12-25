import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import AskPage from "@/pages/questions/ask-page";
import { requireFeature } from "@/settings/features";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/questions/ask")({
  validateSearch: (search: Record<string, unknown>): { edit?: string } =>
    typeof search.edit === "string" ? { edit: search.edit } : {},
  beforeLoad: ({ location }) => {
    requireFeature("questions");
    return requireAuth({ location });
  },
  component: AskPage,
  errorComponent: RouteErrorComponent,
});
