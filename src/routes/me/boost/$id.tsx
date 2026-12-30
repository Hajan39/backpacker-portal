import { createFileRoute } from "@tanstack/react-router";
import BoostPage from "@/pages/me/boost-page";
import { requireAuth } from "@/utils/auth-guards";
import { validateBack } from "@/utils/boost-back";

export const Route = createFileRoute("/me/boost/$id")({
  beforeLoad: requireAuth,
  validateSearch: validateBack,
  component: BoostPage,
});
