import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/me/listings")({
  component: () => <Outlet />,
});
