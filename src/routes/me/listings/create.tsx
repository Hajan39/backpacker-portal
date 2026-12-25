import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/listings/create")({
  validateSearch: (search: Record<string, unknown>): { for?: "rent" } =>
    search.for === "rent" ? { for: "rent" } : {},
  beforeLoad: requireAuth,
});
