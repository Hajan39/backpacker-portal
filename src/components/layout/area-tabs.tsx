import { Link, useLocation } from "@tanstack/react-router";
import {
  BookOpen,
  Briefcase,
  type LucideIcon,
  Map as MapIcon,
  ShoppingBag,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useMainAreas } from "@/components/layout/main-areas";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type AreaId, enabledFeatures, startOf } from "@/settings/features";

const FIRST = {
  jobs: { to: "/marketplace/jobs", icon: Briefcase, label: "nav.mobile.jobs" },
  market: {
    to: "/marketplace/listings",
    icon: ShoppingBag,
    label: "listings.rental.buy",
  },
  trips: { to: "/travel", icon: MapIcon, label: "areaTabs.plans" },
  guides: { to: "/guides", icon: BookOpen, label: "nav.mobile.guides" },
} as const satisfies Record<
  AreaId,
  { to: string; icon: LucideIcon; label: string }
>;

const LAST_SLASH = /(?<=.)\/$/;
const LANGUAGE_OF_GUIDES = /^\/[a-z]{2}(?=\/guides$)/;

/**
 * The parts of an area under the header, on the page of each part. A phone
 * shows all of them at once: what has to be scrolled sideways is not found.
 */
export function AreaTabs() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const area = useMainAreas().find(({ active }) => active);
  if (!area) {
    return null;
  }
  const here = pathname.replace(LAST_SLASH, "").replace(LANGUAGE_OF_GUIDES, "");
  const first = FIRST[area.id];
  const parts = enabledFeatures().filter((feature) => feature.area === area.id);
  const shown = parts.find(({ second }) => second === here)?.path ?? here;
  // `at` says which tab a page belongs to, `to` where the tab leads.
  const tabs = [
    { at: first.to, to: first.to, Icon: first.icon, label: t(first.label) },
    ...parts.map(({ id, path, icon }) => ({
      at: path,
      to: startOf(id),
      Icon: icon,
      label:
        // Short words: three fit next to each other on a phone.
        id === "rentals" ? t("listings.rental.rent") : t(`areaTabs.${id}`),
    })),
  ];
  // Only on the lists: a detail has its own way back.
  if (tabs.length < 2 || !tabs.some(({ at }) => at === shown)) {
    return null;
  }
  return (
    <nav
      aria-label={area.label}
      className="border-border border-b bg-card"
      data-testid="area-tabs"
    >
      <ul
        className={cn(
          "mx-auto grid max-w-7xl gap-1.5 px-4 py-1.5 sm:flex sm:flex-wrap sm:gap-2 sm:px-6 sm:py-2 lg:px-8",
          tabs.length % 3 === 0 ? "grid-cols-3" : "grid-cols-2"
        )}
      >
        {tabs.map(({ at, to, Icon, label }) => {
          const current = at === shown;
          return (
            <li key={at}>
              <Button
                asChild
                className="h-auto w-full gap-1 whitespace-normal px-1 leading-tight max-sm:flex-col max-sm:gap-0.5 max-sm:py-1 max-sm:text-xs sm:gap-1.5 sm:px-3"
                variant={current ? "default" : "outline"}
              >
                <Link
                  aria-current={current ? "page" : undefined}
                  // The registry lists only pages that exist.
                  to={to as "/"}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  <span className="min-w-0">{label}</span>
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
