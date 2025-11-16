import { JobsProvider } from "@contexts/jobs/jobs-context";
import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/me/jobs")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <JobsProvider>
      <Outlet />
    </JobsProvider>
  );
}
