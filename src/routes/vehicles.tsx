import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/vehicles')({
  component: RouteComponent,
});

function RouteComponent() {
  return <Outlet />;
}
