import { createLazyFileRoute } from "@tanstack/react-router";
import ContactPage from "@/pages/info/contact-page";

export const Route = createLazyFileRoute("/info/contact")({
  component: ContactPage,
});
