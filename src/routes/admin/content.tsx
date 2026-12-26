import { createFileRoute } from "@tanstack/react-router";
import ContentPage from "@/pages/admin/content-page";
import {
  CONTENT_TYPES,
  type ContentType,
} from "@/services/admin/admin-service";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/content")({
  validateSearch: (
    search: Record<string, unknown>
  ): { type?: ContentType } => ({
    type: CONTENT_TYPES.find((type) => type === search.type),
  }),
  beforeLoad: requireAdmin,
  component: RouteComponent,
});

function RouteComponent() {
  const { type = "listing" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ContentPage
      onType={(next) => navigate({ search: { type: next }, replace: true })}
      type={type}
    />
  );
}
