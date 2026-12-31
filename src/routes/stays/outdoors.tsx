import { createFileRoute } from "@tanstack/react-router";
import { RouteErrorComponent } from "@/components/common/route-error-component";
import {
  type OutdoorSearchParams,
  OutdoorsPage,
} from "@/pages/stays/outdoors-page";
import { SLEEP_KINDS, viewFrom } from "@/services/outdoors/outdoor-places";
import { requireFeature } from "@/settings/features";

export const Route = createFileRoute("/stays/outdoors")({
  validateSearch: (search: Record<string, unknown>): OutdoorSearchParams => {
    const at = String(search.at ?? "");
    const wanted: unknown[] = Array.isArray(search.kinds) ? search.kinds : [];
    const kinds = SLEEP_KINDS.filter((kind) => wanted.includes(kind));
    return {
      ...(viewFrom(at) && { at }),
      ...(kinds.length > 0 && { kinds }),
      ...(search.water === true && { water: true }),
    };
  },
  beforeLoad: () => requireFeature("stays"),
  component: OutdoorsPage,
  errorComponent: RouteErrorComponent,
});
