import { useLocation } from "@tanstack/react-router";
import {
  BookOpen,
  Briefcase,
  LayoutDashboard,
  Map as MapIcon,
  ShoppingBag,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/auth/auth-context";
import { type AreaId, FEATURES } from "@/settings/features";

const PAGES: Record<AreaId, RegExp> = {
  jobs: /^\/marketplace\/jobs/,
  market: /^\/marketplace\/listings/,
  trips: /^\/travel(\/|$)/,
  guides: /^(?:\/[a-z]{2})?\/guides(\/|$)/,
};
const belongsTo = (area: AreaId, pathname: string) =>
  PAGES[area].test(pathname) ||
  FEATURES.some(
    (feature) =>
      feature.area === area &&
      (pathname === feature.path || pathname.startsWith(`${feature.path}/`))
  );

/** What people come for: the menus, the tabs on a phone and the home page. */
export function useMainAreas() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const areas = [
    {
      id: "jobs",
      to: "/marketplace/jobs",
      Icon: Briefcase,
      label: t("nav.mobile.jobs", "Jobs"),
    },
    {
      id: "market",
      to: "/marketplace/listings",
      Icon: ShoppingBag,
      label: t("nav.mobile.market", "Market"),
    },
    {
      id: "trips",
      to: "/travel",
      Icon: MapIcon,
      label: t("nav.mobile.trips", "Trips"),
    },
    {
      id: "guides",
      to: "/guides",
      Icon: BookOpen,
      label: t("nav.mobile.guides", "Guides"),
    },
  ] as const;
  return areas.map((area) => ({
    ...area,
    active: belongsTo(area.id, pathname),
  }));
}

/**
 * The tabs of a phone. Somebody signed in comes back to their overview most;
 * the guides stay in the menu.
 */
export function usePhoneTabs() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { currentUser } = useAuth();
  const areas = useMainAreas();
  if (!currentUser) {
    return areas;
  }
  const overview = {
    id: "overview",
    to: "/",
    Icon: LayoutDashboard,
    label: t("nav.mobile.overview", "Overview"),
    active: pathname === "/",
  } as const;
  return [overview, ...areas.filter(({ id }) => id !== "guides")];
}
