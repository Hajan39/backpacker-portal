import { createFileRoute } from "@tanstack/react-router";
import MembersPage from "@/pages/admin/members-page";
import {
  MEMBER_FILTERS,
  type MemberFilter,
} from "@/services/admin/admin-service";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/members/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { filter?: MemberFilter } => ({
    filter: MEMBER_FILTERS.find((filter) => filter === search.filter),
  }),
  beforeLoad: requireAdmin,
  component: RouteComponent,
});

function RouteComponent() {
  const { filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <MembersPage
      filter={filter}
      onFilter={(next) => navigate({ search: { filter: next }, replace: true })}
    />
  );
}
