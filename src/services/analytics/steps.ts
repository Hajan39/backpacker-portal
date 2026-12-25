import { analyticsService } from "./analytics-service";

/**
 * The steps from a first visit to a deal, listed for the owner in
 * docs/analytics-setup.md. Sent only with consent. Never add what somebody
 * wrote or searched for, an id, or anything else that leads to a person.
 */
type Steps = {
  /** Something was searched or filtered; `results` tells dead ends. */
  search: { area: "jobs" | "sale" | "rent" | "trips"; results: number };
  view_item: { category: string };
  sign_up: { method: "email" | "google" };
  login: { method: "email" | "google" };
  listing_created: { category: string; for_sale: boolean };
  seller_contacted: { category: string };
  offer_made: Record<string, never>;
  rental_requested: Record<string, never>;
  ride_offered: Record<string, never>;
  trip_created: Record<string, never>;
  question_asked: Record<string, never>;
  watch_created: { kind: string };
  /** A button of an area that has little or nothing to show. */
  start_click: { area: string; action: string };
};

export function trackStep<Name extends keyof Steps>(
  name: Name,
  ...[details]: Steps[Name] extends Record<string, never> ? [] : [Steps[Name]]
): void {
  analyticsService.trackEvent(name, { ...details });
}
