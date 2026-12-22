import { createFileRoute } from "@tanstack/react-router";
import { SavedJobs } from "@/components/jobs/saved-jobs";

export const Route = createFileRoute("/saved")({
  component: SavedJobs,
});
