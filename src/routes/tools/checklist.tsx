import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import { isDay } from "@/pages/tools/checklist";
import ChecklistPage, {
  type ChecklistSearch,
} from "@/pages/tools/checklist-page";
import { isCountry } from "@/pages/tools/facts";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/tools/checklist")({
  validateSearch: (search: Record<string, unknown>): ChecklistSearch => ({
    ...(isCountry(search.country) && { country: search.country }),
    ...(isDay(search.date) && { date: search.date }),
  }),
  beforeLoad: () => requireFeature("checklist"),
  component: ChecklistPage,
  errorComponent: RouteErrorComponent,
});
