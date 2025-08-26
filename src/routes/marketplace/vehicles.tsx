import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/marketplace/vehicles')({
  component: RouteComponent,
});

function RouteComponent() {
  return <Outlet />;
}
