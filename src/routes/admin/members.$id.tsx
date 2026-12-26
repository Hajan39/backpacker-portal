import { createFileRoute } from "@tanstack/react-router";
import MemberPage from "@/pages/admin/member-page";
import { requireAdmin } from "@/utils/auth-guards";

export const Route = createFileRoute("/admin/members/$id")({
  beforeLoad: requireAdmin,
  component: RouteComponent,
});

function RouteComponent() {
  const { id } = Route.useParams();
  // Another member is another page: no open form may stay behind.
  return <MemberPage id={id} key={id} />;
}
