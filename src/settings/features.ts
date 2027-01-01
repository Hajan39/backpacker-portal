import { notFound } from "@tanstack/react-router";
import {
  Bed,
  Bell,
  Calculator,
  Car,
  ListChecks,
  type LucideIcon,
  MapPin,
  MessageCircleQuestion,
  ScrollText,
  ShieldCheck,
  Star,
  Tent,
  Users,
} from "lucide-react";

/**
 * Additions that can be switched off without touching the rest of the site:
 * set VITE_DISABLED_FEATURES (for example "rides,employers") and redeploy.
 * Each one has its own pages, tables and texts (public/locales/<lng>/<id>.json);
 * its name in links is `areaLinks.<id>` in translation.json, in the tabs of its
 * area `areaTabs.<id>`, a short word.
 */
export type FeatureId =
  | "watches"
  | "nearby"
  | "rides"
  | "stays"
  | "rentals"
  | "employers"
  | "budget"
  | "checklist"
  | "safety"
  | "questions"
  | "carsale"
  | "stories";

/** The part of the site where people look for it. */
export type AreaId = "jobs" | "market" | "trips" | "guides";

type Feature = {
  id: FeatureId;
  path: string;
  area: AreaId;
  icon: LucideIcon;
  /** Another list of the same part, reached from the first one. */
  second?: string;
  /** The menus open the second list, while it has more to show. */
  opensSecond?: boolean;
  /** False until its pages exist. */
  ready: boolean;
};

export const FEATURES: Feature[] = [
  {
    id: "questions",
    path: "/questions",
    area: "guides",
    icon: MessageCircleQuestion,
    ready: true,
  },
  { id: "nearby", path: "/nearby", area: "trips", icon: MapPin, ready: true },
  { id: "rides", path: "/rides", area: "trips", icon: Users, ready: true },
  {
    id: "stays",
    path: "/stays",
    second: "/stays/outdoors",
    // The map has places everywhere. Few people offer a bed so far.
    opensSecond: true,
    area: "trips",
    icon: Bed,
    ready: true,
  },
  {
    id: "rentals",
    path: "/marketplace/rentals",
    area: "market",
    icon: Tent,
    ready: true,
  },
  {
    id: "employers",
    path: "/employers",
    area: "jobs",
    icon: Star,
    ready: true,
  },
  {
    id: "budget",
    path: "/tools/budget",
    area: "guides",
    icon: Calculator,
    ready: true,
  },
  {
    id: "checklist",
    path: "/tools/checklist",
    area: "guides",
    icon: ListChecks,
    ready: true,
  },
  {
    id: "stories",
    path: "/travel-logs",
    area: "trips",
    icon: ScrollText,
    ready: true,
  },
  {
    id: "safety",
    path: "/safety",
    area: "trips",
    icon: ShieldCheck,
    ready: true,
  },
  {
    id: "carsale",
    path: "/tools/car-sale",
    area: "market",
    icon: Car,
    ready: true,
  },
  { id: "watches", path: "/me/watches", area: "jobs", icon: Bell, ready: true },
];

/** Whether employers read about paid promotion of jobs, see docs/boost.md. */
export const jobPromotionOffered =
  import.meta.env.VITE_JOB_PROMOTION_OFFER === "1";

const disabled = new Set(
  (import.meta.env.VITE_DISABLED_FEATURES ?? "")
    .split(",")
    .map((id: string) => id.trim())
);

/** Where the menus lead for a feature. */
export function startOf(id: FeatureId): string {
  const feature = FEATURES.find((known) => known.id === id);
  return (feature?.opensSecond && feature.second) || feature?.path || "/";
}

export const enabledFeatures = (): Feature[] =>
  FEATURES.filter(({ id, ready }) => ready && !disabled.has(id));

export const isFeatureEnabled = (id: FeatureId): boolean =>
  enabledFeatures().some((feature) => feature.id === id);

/** For `beforeLoad` of a route: a feature switched off does not exist. */
export function requireFeature(id: FeatureId): void {
  if (!isFeatureEnabled(id)) {
    throw notFound();
  }
}
