import { createLazyFileRoute } from "@tanstack/react-router";
import CommunityPage from "@/pages/community-page";

export const Route = createLazyFileRoute("/community")({
  component: CommunityPage,
});
