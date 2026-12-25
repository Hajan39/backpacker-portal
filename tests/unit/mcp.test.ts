import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LISTING_CATEGORIES } from "../../api/_listings.ts";
import mcp from "../../api/mcp.ts";
import { LISTING_CATEGORIES as ON_THE_SITE } from "../../src/types/listings.ts";

const row = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Two-person tent",
  description: "Dry and light.",
  category: "camping_gear",
  condition: "good",
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-02T10:00:00Z",
  listing_locations: [{ city: "Queenstown", country: "New Zealand" }],
  listing_sales: [{ price: 80, currency: "NZD" }],
};
const fetched = vi.fn();
let visitor = 0;

/** Everybody asks from their own address unless a test says otherwise. */
const post = (method: string, params: object = {}, ip = `ip-${++visitor}`) =>
  mcp(
    new Request("https://site.test/mcp", {
      method: "POST",
      headers: { "x-forwarded-for": ip },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    })
  );
const call = async (name: string, args: object, ip?: string) =>
  (await (await post("tools/call", { name, arguments: args }, ip)).json())
    .result;

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
  vi.stubGlobal("fetch", fetched);
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  fetched.mockImplementation(() =>
    Promise.resolve(
      new Response(JSON.stringify([row]), {
        headers: { "content-range": "0-0/45" },
      })
    )
  );
});
afterEach(() => {
  fetched.mockReset();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("search_listings", () => {
  it("knows the categories of the website", () => {
    expect(LISTING_CATEGORIES).toEqual(Object.values(ON_THE_SITE));
  });

  it("asks only for what is on offer and returns what can be compared", async () => {
    const { structuredContent } = await call("search_listings", {
      query: "tent",
      place: "Queenstown",
    });
    const { searchParams } = new URL(fetched.mock.calls[0][0]);
    expect(searchParams.get("status")).toBe("eq.for_sale");
    expect(searchParams.get("listing_sales.status")).toBe("eq.active");
    expect(searchParams.get("select")).not.toMatch(/owner|latitude|photos/);
    expect(structuredContent).toMatchObject({
      total: 45,
      nextOffset: 1,
      listings: [
        {
          id: row.id,
          price: 80,
          currency: "NZD",
          place: "Queenstown, New Zealand",
          published: "2026-12-01",
          updated: "2026-12-02",
          url: `https://www.backpackerportal.com/marketplace/listings/${row.id}`,
        },
      ],
    });
  });

  it("cannot be talked into another filter", async () => {
    await call("search_listings", { place: "x*),status.eq.(deleted" });
    const { searchParams } = new URL(fetched.mock.calls[0][0]);
    expect(searchParams.get("listing_locations.or")).toBe(
      "(city.ilike.*x status.eq. deleted*,country.ilike.*x status.eq. deleted*)"
    );
  });

  it("does not offer borrowing while it is switched off", async () => {
    vi.stubEnv("VITE_DISABLED_FEATURES", "rentals");
    expect((await call("search_listings", { kind: "rental" })).isError).toBe(
      true
    );
    expect(fetched).not.toHaveBeenCalled();
  });
});

describe("fair use", () => {
  it("never returns more than twenty records, nor the whole database", async () => {
    await call("search_jobs", { limit: 500, country: "CA" });
    expect(new URL(fetched.mock.calls[0][0]).searchParams.get("limit")).toBe(
      "20"
    );
    for (const args of [{ offset: 201 }, { query: "a".repeat(101) }]) {
      expect((await call("search_jobs", args)).isError).toBe(true);
    }
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it("answers the same question from memory", async () => {
    const same = { query: "cached question" };
    await call("search_jobs", same);
    await call("search_jobs", same);
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it("stops a flood with 429, says when to return and lets it back", async () => {
    vi.useFakeTimers();
    const statuses: number[] = [];
    for (let i = 0; i < 16; i++) {
      statuses.push((await post("ping", {}, "flood")).status);
    }
    expect(statuses).toEqual([...Array(15).fill(200), 429]);
    const refused = await post("ping", {}, "flood");
    expect(refused.headers.get("retry-after")).toBe("1");
    expect((await refused.json()).error.data.reason).toBe("rate_limited");
    expect((await post("ping", {}, "somebody-else")).status).toBe(200);
    vi.advanceTimersByTime(1000);
    expect((await post("ping", {}, "flood")).status).toBe(200);
  });

  it("allows fewer searches than light questions, and the limit is adjustable", async () => {
    vi.stubEnv("MCP_SEARCH_LIMIT", "1/2");
    const search = () =>
      post("tools/call", { name: "search_jobs", arguments: {} }, "searcher");
    expect((await search()).status).toBe(200);
    expect((await search()).status).toBe(200);
    expect((await search()).status).toBe(429);
    expect((await post("tools/list", {}, "searcher")).status).toBe(200);
  });

  it("can be switched off, while the description stays readable", async () => {
    vi.stubEnv("MCP_DISABLED", "1");
    expect((await post("tools/list")).status).toBe(503);
    expect((await mcp(new Request("https://site.test/mcp?card"))).status).toBe(
      200
    );
  });

  it("writes down numbers, never the question or the address", async () => {
    await call("search_jobs", { query: "secret wish" }, "203.0.113.9");
    const written = JSON.stringify(vi.mocked(console.log).mock.calls);
    expect(written).toContain("search_jobs");
    expect(written).not.toMatch(/secret|203\.0/);
  });
});
