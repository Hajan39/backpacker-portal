import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import { parseBudgetSearch } from "@/pages/tools/budget";
import BudgetPage from "@/pages/tools/budget-page";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/tools/budget")({
  validateSearch: parseBudgetSearch,
  beforeLoad: () => requireFeature("budget"),
  component: BudgetPage,
  errorComponent: RouteErrorComponent,
});
