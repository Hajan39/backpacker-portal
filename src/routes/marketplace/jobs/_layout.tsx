import { JobsProvider } from '@contexts/jobs/jobs-context';
import { createFileRoute, Outlet } from '@tanstack/react-router';

const JobsLayout = () => {
  return (
    <JobsProvider>
      <Outlet />
    </JobsProvider>
  );
};

export const Route = createFileRoute('/marketplace/jobs/_layout')({
  component: JobsLayout,
});
