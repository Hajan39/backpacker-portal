import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import SafetyPage, { type SafetySearch } from "@/pages/safety/safety-page";
import { isCountry } from "@/pages/tools/facts";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/safety")({
  validateSearch: (search: Record<string, unknown>): SafetySearch =>
    isCountry(search.country) ? { country: search.country } : {},
  beforeLoad: () => requireFeature("safety"),
  component: SafetyPage,
  errorComponent: RouteErrorComponent,
});
