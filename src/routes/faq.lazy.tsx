import { createLazyFileRoute } from "@tanstack/react-router";
import FaqPage from "@/pages/info/faq-page";

export const Route = createLazyFileRoute("/faq")({
  component: FaqPage,
});
