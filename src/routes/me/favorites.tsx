import { createFileRoute } from "@tanstack/react-router";
import FavoritesPage from "@/pages/me/favorites-page";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/favorites")({
  beforeLoad: requireAuth,
  component: FavoritesPage,
});
