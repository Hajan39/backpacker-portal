import type { QueryClient } from "@tanstack/react-query";

/**
 * What has to be read again after a change. One list for each kind of thing,
 * so that no page keeps showing the old state. The beginnings of query keys.
 */
const SHOWN_IN = {
  jobs: [
    "job",
    "jobs",
    "jobs-infinite",
    "jobs-count",
    "jobs-map",
    "jobs-similar",
    "my-jobs",
    "saved-jobs",
  ],
  applications: ["job-application", "my-applications"],
  listings: [
    "listing",
    "listings",
    "listings-map",
    "promoted-listings",
    "offers",
    "my-offer",
    "myOffers",
    "transfer",
    "deals-to-rate",
  ],
  trips: ["trip", "travel-plan", "travel-plans", "my-travel-plans"],
  stories: ["travel-log", "travel-logs-public"],
} as const;

export function refresh(
  queryClient: QueryClient,
  what: keyof typeof SHOWN_IN
): void {
  for (const key of SHOWN_IN[what]) {
    void queryClient.invalidateQueries({ queryKey: [key] });
  }
}
