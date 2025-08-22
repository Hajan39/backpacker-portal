import { JobsProvider } from '@contexts/jobs/jobs-context';
import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/jobs')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <JobsProvider>
      <Outlet />
    </JobsProvider>
  );
}
