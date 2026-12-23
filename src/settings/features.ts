import { notFound } from "@tanstack/react-router";
import {
  Bell,
  Calculator,
  Car,
  ListChecks,
  type LucideIcon,
  MapPin,
  Star,
  Users,
} from "lucide-react";

/**
 * Additions that can be switched off without touching the rest of the site:
 * set VITE_DISABLED_FEATURES (for example "rides,employers") and redeploy.
 * Each one has its own pages, tables and texts (public/locales/<lng>/<id>.json).
 */
export type FeatureId =
  | "watches"
  | "nearby"
  | "rides"
  | "employers"
  | "budget"
  | "checklist"
  | "carsale";

type Feature = {
  id: FeatureId;
  path: string;
  icon: LucideIcon;
  /** False until its pages exist. */
  ready: boolean;
};

export const FEATURES: Feature[] = [
  { id: "nearby", path: "/nearby", icon: MapPin, ready: false },
  { id: "rides", path: "/rides", icon: Users, ready: false },
  { id: "employers", path: "/employers", icon: Star, ready: false },
  { id: "budget", path: "/tools/budget", icon: Calculator, ready: false },
  { id: "checklist", path: "/tools/checklist", icon: ListChecks, ready: false },
  { id: "carsale", path: "/tools/car-sale", icon: Car, ready: false },
  { id: "watches", path: "/me/watches", icon: Bell, ready: false },
];

const disabled = new Set(
  (import.meta.env.VITE_DISABLED_FEATURES ?? "")
    .split(",")
    .map((id: string) => id.trim())
);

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
