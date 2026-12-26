import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SecondStepGate } from "@/components/admin/second-step";

export const Route = createFileRoute("/admin")({
  component: () => (
    <SecondStepGate>
      <Outlet />
    </SecondStepGate>
  ),
});
