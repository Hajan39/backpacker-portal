import { createLazyFileRoute } from "@tanstack/react-router";
import PrivacyPolicyPage from "@/pages/legal/privacy-policy-page";

export const Route = createLazyFileRoute("/legal/privacy-policy")({
  component: PrivacyPolicyPage,
});
