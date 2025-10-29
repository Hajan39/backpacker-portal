import { createFileRoute, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/marketplace/listings')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <Outlet />
  );
}
