import { createFileRoute } from "@tanstack/react-router";
import CommunityProfilePage from "@/pages/community-profile-page";

export const Route = createFileRoute("/community/$uid")({
  component: CommunityProfilePage,
});
