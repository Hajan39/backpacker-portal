import { createFileRoute } from "@tanstack/react-router";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/travel-logs/")({
  beforeLoad: () => requireFeature("stories"),
});
