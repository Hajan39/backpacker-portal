import { createFileRoute } from "@tanstack/react-router";
import ContentPage from "@/pages/admin/content-page";
import {
  CONTENT_STATES,
  CONTENT_TYPES,
  type ContentState,
  type ContentType,
} from "@/services/admin/admin-service";
import { requireAdmin } from "@/utils/auth-guards";

type Search = { type?: ContentType; state?: ContentState };

export const Route = createFileRoute("/admin/content")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    type: CONTENT_TYPES.find((type) => type === search.type),
    state: CONTENT_STATES.find((state) => state === search.state),
  }),
  beforeLoad: requireAdmin,
  component: RouteComponent,
});

function RouteComponent() {
  const { type = "listing", state = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ContentPage
      onChange={(next) =>
        navigate({ search: { type, state, ...next }, replace: true })
      }
      state={state}
      type={type}
    />
  );
}
