import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/listings/$id")({
  beforeLoad: requireAuth,
});
