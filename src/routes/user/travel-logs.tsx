import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/user/travel-logs")({
  beforeLoad: requireAuth,
});
