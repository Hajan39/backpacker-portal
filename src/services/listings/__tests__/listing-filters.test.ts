import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordQueries } from "@/test/query-recorder";

const db = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/settings/supabase", () => ({ supabase: db }));

import { getActiveListings } from "../listings-service";

type Filters = NonNullable<Parameters<typeof getActiveListings>[0]>;

const row = (id: string, more: Record<string, unknown> = {}) => ({
  id,
  category: "vehicle",
  status: "for_sale",
  listing_vehicle_details: {
    make: "Toyota",
    model: "HiAce",
    year: 2010,
    mileage_km: 200_000,
  },
  listing_sales: [
    { price: 5000, currency: "NZD", status: "active" },
  ],
  listing_locations: [
    {
      city: "Auckland",
      country: "New Zealand",
      latitude: -36.8,
      longitude: 174.7,
      is_primary: true,
    },
  ],
  ...more,
});

let calls: unknown[][];
const serve = (...batches: unknown[][]) => {
  const recorded = recordQueries(
    ...batches.map((data) => ({ data, error: null }))
  );
  calls = recorded.calls;
  db.from.mockImplementation(recorded.from);
};

const found = async (options?: Filters) =>
  (await getActiveListings(options)).map(({ id }) => id);

beforeEach(() => {
  serve([row("van")]);
});

describe("marketplace filters", () => {
  it("asks only for what is on sale, and for the chosen category", async () => {
    await getActiveListings({
      filters: { category: "vehicle", condition: "good" },
    } as Filters);
    expect(calls).toContainEqual(["eq", "status", "for_sale"]);
    expect(calls).toContainEqual(["eq", "category", "vehicle"]);
    expect(calls).toContainEqual(["eq", "condition", "good"]);
  });

  it.each([
    ["min_price", 5000, 5001],
    ["max_price", 5000, 4999],
    ["min_year", 2010, 2011],
    ["max_year", 2010, 2009],
    ["min_mileage", 200_000, 200_001],
    ["max_mileage", 200_000, 199_999],
    ["currency", "NZD", "AUD"],
    ["make", "Toyota", "Mazda"],
    ["model", "hiace", "bongo"],
    ["location", "auck", "wellington"],
    ["location", "zealand", "australia"],
  ])("%s keeps %s and leaves out %s", async (name, keeps, leavesOut) => {
    expect(await found({ filters: { [name]: keeps } })).toEqual(["van"]);
    expect(await found({ filters: { [name]: leavesOut } })).toEqual([]);
  });

  it("the map shows what lies inside it, edges included", async () => {
    const mapBounds = { north: -36, south: -37, east: 175, west: 174 };
    const inside = (change: Partial<typeof mapBounds>) =>
      found({ mapBounds: { ...mapBounds, ...change } } as Filters);
    expect(await inside({})).toEqual(["van"]);
    expect(
      await inside({ north: -36.8, south: -36.8, east: 174.7, west: 174.7 })
    ).toEqual(["van"]);
    expect(await inside({ north: -36.9 })).toEqual([]);
    expect(await inside({ south: -36.7 })).toEqual([]);
    expect(await inside({ east: 174.6 })).toEqual([]);
    expect(await inside({ west: 174.8 })).toEqual([]);
    for (const [latitude, longitude] of [
      [null, 174.7],
      [-36.8, null],
    ]) {
      serve([
        row("nowhere", {
          listing_locations: [{ latitude, longitude, is_primary: true }],
        }),
      ]);
      expect(await inside({})).toEqual([]);
    }
  });

  it("looks further until the page of matching listings is full", async () => {
    const cheap = { listing_sales: [{ price: 1, currency: "NZD", status: "active" }] };
    serve([row("a"), row("x", cheap), row("b"), row("c")]);
    expect(
      await found({
        filters: { min_price: 100 },
        pagination: { limit: 2, offset: 1 },
      })
    ).toEqual(["b", "c"]);
  });

  it("does not move promoted listings in the results", async () => {
    serve([
      row("plain"),
      row("top", {
        listing_promotions: [
          { starts_at: "2020-01-01T00:00:00Z", ends_at: "2999-01-01T00:00:00Z" },
        ],
      }),
    ]);
    expect(await found()).toEqual(["plain", "top"]);
  });
});
