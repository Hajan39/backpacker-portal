import { createFileRoute } from "@tanstack/react-router";
import EmployerPage from "@/pages/employers/employer-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/employers/$slug")({
  beforeLoad: () => requireFeature("employers"),
  component: EmployerPage,
});
