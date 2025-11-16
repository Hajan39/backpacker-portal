import { createLazyFileRoute } from "@tanstack/react-router";
import CookiesPage from "@/pages/legal/cookies-page";

export const Route = createLazyFileRoute("/legal/cookies")({
  component: CookiesPage,
});
