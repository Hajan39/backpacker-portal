import WatchesPage from "@pages/me/watches-page";
import { createFileRoute } from "@tanstack/react-router";
import { requireFeature } from "@/settings/features";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/watches")({
  beforeLoad: (context) => {
    requireFeature("watches");
    return requireAuth(context);
  },
  component: WatchesPage,
});
