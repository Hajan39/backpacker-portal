import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/travel-logs/create")({
  beforeLoad: requireAuth,
});
