import { createLazyFileRoute } from "@tanstack/react-router";
import TermsOfServicePage from "@/pages/legal/terms-of-service-page";

export const Route = createLazyFileRoute("/legal/terms-of-service")({
  component: TermsOfServicePage,
});
