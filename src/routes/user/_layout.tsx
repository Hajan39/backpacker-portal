import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/user/_layout")({
  component: UserLayout,
});

function UserLayout() {
  return (
    <div className="bg-muted">
      <Outlet />
    </div>
  );
}
