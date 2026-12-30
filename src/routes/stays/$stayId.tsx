import { createFileRoute } from "@tanstack/react-router";
import { StayPage } from "@/pages/stays/stay-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/stays/$stayId")({
  beforeLoad: () => requireFeature("stays"),
  component: StayPage,
});
