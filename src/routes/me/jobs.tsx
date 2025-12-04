import { JobsProvider } from "@contexts/jobs/jobs-context";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/jobs")({
  beforeLoad: requireAuth,
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <JobsProvider>
      <Outlet />
    </JobsProvider>
  );
}
