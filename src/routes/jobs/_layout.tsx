import { createFileRoute, Outlet } from '@tanstack/react-router';
import { JobsProvider } from '../../contexts/jobs/jobs-context';

const JobsLayout = () => {
    return (
        <JobsProvider>
            <Outlet />
        </JobsProvider>
    );
};

export const Route = createFileRoute('/jobs/_layout')({
    component: JobsLayout,
});