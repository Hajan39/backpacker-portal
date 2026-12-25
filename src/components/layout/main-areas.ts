import { useLocation } from "@tanstack/react-router";
import { BookOpen, Briefcase, Map as MapIcon, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";

const MARKET = /^\/marketplace\/(listings|rentals)/;
const TRIPS = /^\/travel(\/|$)/;
const GUIDES = /^(?:\/[a-z]{2})?\/guides(\/|$)/;

/** What people come for: the menu on a computer and the tabs on a phone. */
export function useMainAreas() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return [
    {
      to: "/marketplace/jobs",
      Icon: Briefcase,
      label: t("nav.mobile.jobs", "Jobs"),
      active: pathname.startsWith("/marketplace/jobs"),
    },
    {
      to: "/marketplace/listings",
      Icon: ShoppingBag,
      label: t("nav.mobile.market", "Market"),
      active: MARKET.test(pathname),
    },
    {
      to: "/travel",
      Icon: MapIcon,
      label: t("nav.mobile.trips", "Trips"),
      active: TRIPS.test(pathname),
    },
    {
      to: "/guides",
      Icon: BookOpen,
      label: t("nav.mobile.guides", "Guides"),
      active: GUIDES.test(pathname),
    },
  ] as const;
}
