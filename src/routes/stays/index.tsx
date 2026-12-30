import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import { StaysPage } from "@/pages/stays/stays-page";
import { STAY_KINDS, type StayKind } from "@/services/stays/stay-form";
import type { StaySearch } from "@/services/stays/stays-service";
import { requireFeature } from "@/settings/features";

const COUNTRY = /^[A-Z]{2}$/;

export const Route = createFileRoute("/stays/")({
  validateSearch: (search: Record<string, unknown>): StaySearch => {
    const town =
      search.town === undefined ? "" : String(search.town).slice(0, 80);
    return {
      ...(STAY_KINDS.includes(search.kind as StayKind) && {
        kind: search.kind as StayKind,
      }),
      ...(COUNTRY.test(String(search.country)) && {
        country: String(search.country),
      }),
      ...(town && { town }),
    };
  },
  beforeLoad: () => requireFeature("stays"),
  component: StaysPage,
  errorComponent: RouteErrorComponent,
});
