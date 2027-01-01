import { createFileRoute } from "@tanstack/react-router";
import {
  SpotEditPage,
  type SpotEditSearch,
} from "@/pages/stays/spot-edit-page";
import { viewFrom } from "@/services/outdoors/outdoor-places";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/stays/spot")({
  validateSearch: (search: Record<string, unknown>): SpotEditSearch => {
    const at = String(search.at ?? "");
    return {
      ...(viewFrom(at) && { at }),
      ...(typeof search.spot === "string" && { spot: search.spot }),
    };
  },
  beforeLoad: () => requireFeature("stays"),
  component: SpotEditPage,
});
