import { createFileRoute, Outlet } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/listings")({
  beforeLoad: requireAuth,
  component: () => <Outlet />,
});
