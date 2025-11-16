import { createLazyFileRoute } from "@tanstack/react-router";
import AboutPage from "@/pages/info/about-page";

export const Route = createLazyFileRoute("/info/about")({
  component: AboutPage,
});
