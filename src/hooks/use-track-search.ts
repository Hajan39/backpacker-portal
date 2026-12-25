import { useEffect, useRef } from "react";
import { trackStep } from "@/services/analytics/steps";

/** People type; one search is counted when they stop. */
const SETTLED_MS = 1500;

/**
 * Counts a search once its results are there. `filters` only tells one search
 * from another and is not sent anywhere.
 */
export function useTrackSearch(
  area: "jobs" | "sale" | "rent" | "trips",
  filters: string | null,
  results: number | undefined
): void {
  const counted = useRef<string | null>(null);
  useEffect(() => {
    if (filters === null) {
      counted.current = null;
      return;
    }
    if (results === undefined || counted.current === filters) {
      return;
    }
    const timer = setTimeout(() => {
      counted.current = filters;
      trackStep("search", { area, results });
    }, SETTLED_MS);
    return () => clearTimeout(timer);
  }, [area, filters, results]);
}
