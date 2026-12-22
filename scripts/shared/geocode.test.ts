import { describe, expect, it, vi } from "vitest";
import {
  type CacheEntry,
  createGeocoder,
  createRateLimiter,
  type GeocodeCache,
  normalizeLocation,
} from "./geocode.ts";

function memoryCache(): GeocodeCache & { map: Map<string, CacheEntry> } {
  const map = new Map<string, CacheEntry>();
  return {
    map,
    get: async (q) => map.get(q) ?? null,
    set: async (q, e) => {
      map.set(q, e);
    },
  };
}

const hit = () => new Response(JSON.stringify([{ lat: "1.5", lon: "2.5" }]));

function setup(respond: () => Response = hit, maxLookups?: number) {
  let clock = 0;
  const calls: { at: number; url: string; agent: string }[] = [];
  const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({
      at: clock,
      url,
      agent: (init?.headers as Record<string, string>)["User-Agent"],
    });
    return respond();
  });
  const cache = memoryCache();
  const geocoder = createGeocoder(cache, {
    fetchImpl: fetchImpl as unknown as typeof fetch,
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
    },
    maxLookups,
  });
  return { geocoder, cache, calls };
}

describe("normalizeLocation", () => {
  it.each([
    ["  Queenstown ,  New Zealand. ", "queenstown, new zealand"],
    ["USA", "usa"],
    ["Remote / Worldwide", null],
    ["Europe", null],
    ["", null],
    ["-", null],
  ])("%j → %j", (input, expected) => {
    expect(normalizeLocation(input)).toBe(expected);
  });
});

describe("createRateLimiter", () => {
  it("spaces calls by the interval", async () => {
    let clock = 0;
    const waits: number[] = [];
    const wait = createRateLimiter(
      1000,
      () => clock,
      async (ms) => {
        waits.push(ms);
        clock += ms;
      }
    );
    await wait();
    await wait();
    clock += 400;
    await wait();
    expect(waits).toEqual([1000, 600]);
  });
});

describe("createGeocoder", () => {
  it("looks each distinct location up once, at most once a second", async () => {
    const { geocoder, calls } = setup();
    expect(await geocoder.geocode("Queenstown")).toEqual({
      latitude: 1.5,
      longitude: 2.5,
    });
    await geocoder.geocode(" queenstown ");
    await geocoder.geocode("Wanaka");
    expect(calls).toHaveLength(2);
    expect(calls[1].at - calls[0].at).toBeGreaterThanOrEqual(1000);
    expect(calls[0].agent).toContain("BackpackerPortalBot/1.0");
  });

  it("uses the persistent cache and honours the cap", async () => {
    const { geocoder, cache, calls } = setup(hit, 1);
    cache.map.set("cached", { found: false, latitude: null, longitude: null });
    expect(await geocoder.geocode("cached")).toBeNull();
    await geocoder.geocode("first");
    expect(await geocoder.geocode("second")).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it("stops after a refusal without throwing", async () => {
    const { geocoder, cache, calls } = setup(
      () => new Response("", { status: 403 })
    );
    expect(await geocoder.geocode("Queenstown")).toBeNull();
    expect(await geocoder.geocode("Wanaka")).toBeNull();
    expect(calls).toHaveLength(1);
    expect(cache.map.size).toBe(0);
    expect(geocoder.stats.errors).toHaveLength(1);
  });

  it("never queries when the cache is unreadable", async () => {
    const fetchImpl = vi.fn();
    const geocoder = createGeocoder(
      {
        get: () => Promise.reject(new Error("geocode_cache read failed: x")),
        set: async () => undefined,
      },
      { fetchImpl }
    );
    expect(await geocoder.geocode("Queenstown")).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
