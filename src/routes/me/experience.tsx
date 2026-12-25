import ExperiencePage from "@pages/me/experience-page";
import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "@/utils/auth-guards";

export const Route = createFileRoute("/me/experience")({
  beforeLoad: requireAuth,
  component: ExperiencePage,
});
