/**
 * Location → coordinates via OpenStreetMap Nominatim, within its usage policy
 * (https://operations.osmfoundation.org/policies/nominatim/): identifying
 * User-Agent, at most one request per second, results cached, small volume.
 * Geocoding is best effort and never throws.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  BOT_USER_AGENT,
  type FetchDeps,
  fetchWithRetry,
  sleepMs,
} from "./http.ts";

const ENDPOINT =
  "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=";
const MIN_INTERVAL_MS = 1100;
const FIRST_PLACE = /[/,&]/;
export const MAX_LOOKUPS_PER_RUN = 150;

const WHITESPACE = /\s+/g;
const SPACE_BEFORE_COMMA = /\s*,\s*/g;
const EDGE_PUNCTUATION = /^[\s,.;:|/-]+|[\s,.;:|/-]+$/g;
// Strings that do not name a place; a pin for them would be wrong.
const NOT_A_PLACE =
  /\b(remote|worldwide|anywhere|online|various|multiple locations|global)\b|^(europe|asia|africa|south america|north america|oceania|usa?|uk|united states|united kingdom|australia|new zealand|canada|south africa)$/;
const MAX_QUERY_LENGTH = 200;

export type Coordinates = { latitude: number; longitude: number };

export type CacheEntry = {
  found: boolean;
  latitude: number | null;
  longitude: number | null;
};

export type GeocodeCache = {
  /** `null` = not cached. Throws when the cache cannot be read. */
  get(query: string): Promise<CacheEntry | null>;
  set(query: string, entry: CacheEntry): Promise<void>;
};

export type Geocoder = {
  geocode(
    location: string,
    country?: string | null
  ): Promise<Coordinates | null>;
  stats: { lookups: number; errors: string[]; stopped: boolean };
};

export function normalizeLocation(location: string): string | null {
  const value = location
    .toLowerCase()
    .replace(WHITESPACE, " ")
    .replace(SPACE_BEFORE_COMMA, ", ")
    .replace(EDGE_PUNCTUATION, "")
    .slice(0, MAX_QUERY_LENGTH);
  if (value.length < 2 || NOT_A_PLACE.test(value)) {
    return null;
  }
  return value;
}

/** Returns a function that resolves no more often than every `intervalMs`. */
export function createRateLimiter(
  intervalMs: number,
  now: () => number = Date.now,
  sleep: (ms: number) => Promise<void> = sleepMs
): () => Promise<void> {
  let nextSlot = 0;
  return async () => {
    const current = now();
    const slot = Math.max(current, nextSlot);
    nextSlot = slot + intervalMs;
    if (slot > current) {
      await sleep(slot - current);
    }
  };
}

export function supabaseGeocodeCache(supabase: SupabaseClient): GeocodeCache {
  return {
    async get(query) {
      const { data, error } = await supabase
        .from("geocode_cache")
        .select("found, latitude, longitude")
        .eq("query", query)
        .maybeSingle();
      if (error) {
        throw new Error(`geocode_cache read failed: ${error.message}`);
      }
      return data as CacheEntry | null;
    },
    async set(query, entry) {
      const { error } = await supabase
        .from("geocode_cache")
        .upsert({ query, ...entry }, { onConflict: "query" });
      if (error) {
        throw new Error(`geocode_cache write failed: ${error.message}`);
      }
    },
  };
}

const toCoordinates = (entry: CacheEntry): Coordinates | null =>
  entry.found && entry.latitude !== null && entry.longitude !== null
    ? { latitude: entry.latitude, longitude: entry.longitude }
    : null;

export function createGeocoder(
  cache: GeocodeCache,
  deps: FetchDeps & { now?: () => number; maxLookups?: number } = {}
): Geocoder {
  const sleep = deps.sleep ?? sleepMs;
  const maxLookups = deps.maxLookups ?? MAX_LOOKUPS_PER_RUN;
  const wait = createRateLimiter(MIN_INTERVAL_MS, deps.now ?? Date.now, sleep);
  const memo = new Map<string, Coordinates | null>();
  const stats: Geocoder["stats"] = { lookups: 0, errors: [], stopped: false };

  async function lookup(
    query: string,
    cacheKey: string,
    country: string | null
  ): Promise<Coordinates | null> {
    // A cache that cannot be read stops geocoding: never query uncached.
    const cached = await cache.get(cacheKey);
    if (cached) {
      return toCoordinates(cached);
    }
    if (stats.lookups >= maxLookups) {
      return null;
    }
    await wait();
    stats.lookups += 1;
    const res = await fetchWithRetry(
      `${ENDPOINT}${encodeURIComponent(query)}${country ? `&countrycodes=${country.toLowerCase()}` : ""}`,
      { headers: { "User-Agent": BOT_USER_AGENT } },
      { fetchImpl: deps.fetchImpl, sleep }
    );
    if (!res.ok) {
      // Refused or overloaded: leave Nominatim alone for the rest of the run.
      stats.stopped = true;
      throw new Error(`Nominatim HTTP ${res.status}`);
    }
    const [hit] = (await res.json()) as Array<{ lat: string; lon: string }>;
    const latitude = Number(hit?.lat);
    const longitude = Number(hit?.lon);
    const found = Number.isFinite(latitude) && Number.isFinite(longitude);
    const entry: CacheEntry = {
      found,
      latitude: found ? latitude : null,
      longitude: found ? longitude : null,
    };
    await cache.set(cacheKey, entry);
    return toCoordinates(entry);
  }

  return {
    stats,
    async geocode(location, country = null) {
      const query = normalizeLocation(location);
      if (!query || stats.stopped) {
        return null;
      }
      // "Hamilton" is a different place in New Zealand and in Scotland.
      const cacheKey = country ? `${query}|${country}` : query;
      const known = memo.get(cacheKey);
      if (known !== undefined) {
        return known;
      }
      let coords: Coordinates | null = null;
      try {
        coords = await lookup(query, cacheKey, country);
        // "Marlborough/Blenheim/Picton" and "Banff, Canmore region" are not
        // places on a map; their first name is. Only safe within a country.
        const [first] = query.split(FIRST_PLACE);
        const place = first.trim();
        if (!coords && country && place && place !== query) {
          coords = await lookup(place, `${place}|${country}`, country);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        stats.errors.push(message);
        if (message.startsWith("geocode_cache")) {
          stats.stopped = true;
        }
        console.warn(`  Geocoding skipped for "${query}": ${message}`);
      }
      memo.set(cacheKey, coords);
      return coords;
    },
  };
}
