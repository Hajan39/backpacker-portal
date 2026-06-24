import { JobsProvider } from "@contexts/jobs/jobs-context";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";

export const Route = createFileRoute("/marketplace/jobs")({
  component: RouteComponent,
  errorComponent: RouteErrorComponent,
});

function RouteComponent() {
  return (
    <JobsProvider>
      <Outlet />
    </JobsProvider>
  );
}
