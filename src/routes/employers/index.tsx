import { createFileRoute } from "@tanstack/react-router";
import EmployersPage from "@/pages/employers/employers-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/employers/")({
  beforeLoad: () => requireFeature("employers"),
  component: EmployersPage,
});
