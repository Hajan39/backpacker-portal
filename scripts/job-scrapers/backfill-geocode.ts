/**
 * Add coordinates to jobs that have none, most common locations first, using
 * the shared cache and per-run lookup cap. Safe to run repeatedly.
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx backfill-geocode.ts
 */
import { fileURLToPath } from "node:url";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createGeocoder,
  type Geocoder,
  normalizeLocation,
  supabaseGeocodeCache,
} from "../shared/geocode.ts";
import { createSupabaseClient } from "../shared/job-importer.ts";

const PAGE_SIZE = 1000;
const UPDATE_CHUNK = 100;

type JobLocation = {
  id: string;
  location: string | null;
  country?: string | null;
};

export type LocationGroup = {
  location: string;
  country: string | null;
  ids: string[];
};

/** Job ids per distinct location, most common location first. */
export function groupByLocation(rows: JobLocation[]): LocationGroup[] {
  const groups = new Map<string, LocationGroup>();
  for (const row of rows) {
    const query = normalizeLocation(row.location ?? "");
    if (query) {
      const country = row.country ?? null;
      const key = `${country ?? ""}|${query}`;
      const group = groups.get(key) ?? { location: query, country, ids: [] };
      group.ids.push(row.id);
      groups.set(key, group);
    }
  }
  return [...groups.values()].sort((a, b) => b.ids.length - a.ids.length);
}

async function fetchJobsWithoutCoordinates(
  supabase: SupabaseClient
): Promise<JobLocation[]> {
  const rows: JobLocation[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("jobs")
      .select("id, location, country")
      .eq("listed", true)
      .is("latitude", null)
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      throw new Error(`Failed to read jobs: ${error.message}`);
    }
    rows.push(...(data as JobLocation[]));
    if (data.length < PAGE_SIZE) {
      return rows;
    }
  }
}

export async function backfill(
  supabase: SupabaseClient,
  geocoder: Geocoder
): Promise<{ jobs: number; updated: number }> {
  const rows = await fetchJobsWithoutCoordinates(supabase);
  let updated = 0;
  // Cached locations cost nothing, so keep going after the lookup cap is hit.
  for (const { location, country, ids } of groupByLocation(rows)) {
    const coords = await geocoder.geocode(location, country);
    if (!coords) {
      continue;
    }
    for (let i = 0; i < ids.length; i += UPDATE_CHUNK) {
      const chunk = ids.slice(i, i + UPDATE_CHUNK);
      const { error } = await supabase
        .from("jobs")
        .update(coords)
        .in("id", chunk)
        .is("latitude", null);
      if (error) {
        throw new Error(`Failed to update jobs: ${error.message}`);
      }
      updated += chunk.length;
    }
  }
  return { jobs: rows.length, updated };
}

async function main() {
  const supabase = createSupabaseClient();
  const geocoder = createGeocoder(supabaseGeocodeCache(supabase));
  const { jobs, updated } = await backfill(supabase, geocoder);
  console.log(
    `Jobs without coordinates: ${jobs}; updated: ${updated}; new lookups: ${geocoder.stats.lookups}; errors: ${geocoder.stats.errors.length}`
  );
  process.exit(geocoder.stats.errors.length > 0 ? 1 : 0);
}

// Only run when invoked directly (not when imported by a test).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error("Geocode backfill failed:", error);
    process.exit(1);
  });
}
