import { supabase } from "@/settings/supabase";

/**
 * Live counts for the homepage social-proof strip. Each count is best-effort:
 * a failed/blocked query resolves to null so the tile can hide rather than
 * showing a fabricated number.
 */
export type LandingStats = {
  jobs: number | null;
  listings: number | null;
  travelStories: number | null;
  members: number | null;
};

async function safeCount(
  build: () => PromiseLike<{ count: number | null; error: unknown }>
): Promise<number | null> {
  try {
    const { count, error } = await build();
    return error ? null : (count ?? null);
  } catch {
    return null;
  }
}

export async function getLandingStats(): Promise<LandingStats> {
  const [jobs, listings, travelStories, members] = await Promise.all([
    safeCount(() =>
      supabase
        .from("jobs")
        .select("*", { count: "exact", head: true })
        .eq("listed", true)
    ),
    safeCount(() =>
      supabase
        .from("listings")
        .select("*", { count: "exact", head: true })
        .eq("status", "for_sale")
    ),
    safeCount(() =>
      supabase
        .from("travel_logs")
        .select("*", { count: "exact", head: true })
        .eq("visibility", "PUBLIC")
    ),
    safeCount(() =>
      supabase.from("users").select("id", { count: "exact", head: true })
    ),
  ]);

  return { jobs, listings, travelStories, members };
}

/**
 * Human-friendly, never-inflated count. Small numbers are shown exactly;
 * larger ones are rounded DOWN to a clean threshold with a "+".
 */
export function formatCount(n: number): string {
  if (n < 10) {
    return String(n);
  }
  if (n < 100) {
    return `${Math.floor(n / 10) * 10}+`;
  }
  if (n < 1000) {
    return `${Math.floor(n / 50) * 50}+`;
  }
  if (n < 10_000) {
    const k = Math.floor(n / 100) / 10;
    return `${k}k+`;
  }
  return `${Math.floor(n / 1000)}k+`;
}
