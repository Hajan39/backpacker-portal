import { createFileRoute, Outlet } from '@tanstack/react-router';
import { JobsProvider } from '../contexts/jobs/jobs-context';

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
