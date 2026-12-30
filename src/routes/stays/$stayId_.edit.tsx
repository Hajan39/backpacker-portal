import { createFileRoute } from "@tanstack/react-router";
import { StayEditPage } from "@/pages/stays/stay-edit-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/stays/$stayId_/edit")({
  beforeLoad: () => requireFeature("stays"),
  component: () => <StayEditPage stayId={Route.useParams().stayId} />,
});
