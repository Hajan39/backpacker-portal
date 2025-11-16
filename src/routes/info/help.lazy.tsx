import { createLazyFileRoute } from "@tanstack/react-router";
import HelpPage from "@/pages/info/help-page";

export const Route = createLazyFileRoute("/info/help")({
  component: HelpPage,
});
