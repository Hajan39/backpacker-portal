import { createFileRoute } from "@tanstack/react-router";
import { StayEditPage } from "@/pages/stays/stay-edit-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/stays/new")({
  beforeLoad: () => requireFeature("stays"),
  component: () => <StayEditPage />,
});
