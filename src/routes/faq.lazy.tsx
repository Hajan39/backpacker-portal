import { createLazyFileRoute } from "@tanstack/react-router";
import FAQPage from "@/pages/info/faq-page";

export const Route = createLazyFileRoute("/faq")({
  component: FAQPage,
});
