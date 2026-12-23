import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sitemap, { landingPages } from "../../api/sitemap.ts";

const get = (part?: string) =>
  sitemap(
    new Request(`https://site.test/api/sitemap${part ? `?part=${part}` : ""}`)
  );
const row = { id: "a1", updated_at: "2026-12-20T10:00:00Z" };
let urls: string[] = [];
function stub(rows: (url: string) => unknown[], status = 200) {
  vi.stubGlobal("fetch", async (input: string) => {
    const url = decodeURIComponent(String(input));
    urls.push(url);
    return new Response(JSON.stringify(rows(url)), { status });
  });
}

beforeEach(() => {
  urls = [];
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sitemap", () => {
  it("indexes only parts that have pages", async () => {
    stub((url) => (url.includes("/listings?") ? [row] : []));
    const xml = await (await get()).text();
    expect(xml).toContain("/sitemap-jobs.xml");
    expect(xml).toContain("/sitemap-listings.xml");
    expect(xml).not.toContain("/sitemap-travel.xml");
  });

  it("lists reviewed employers by their slug, unless switched off", async () => {
    const employer = { slug: "hill-orchard-1a2b", updated_at: row.updated_at };
    stub((url) => (url.includes("/public_employers?") ? [employer] : []));
    expect(await (await get()).text()).toContain("/sitemap-employers.xml");
    const xml = await (await get("employers")).text();
    expect(xml).toContain("/employers/hill-orchard-1a2b</loc>");
    expect(xml).toContain("/employers</loc>");

    vi.stubEnv("VITE_DISABLED_FEATURES", "rides, employers");
    expect(await (await get()).text()).not.toContain("employers");
  });

  it("keeps the index when employers cannot be read", async () => {
    vi.stubGlobal("fetch", async (input: string) =>
      String(input).includes("public_employers")
        ? new Response("{}", { status: 404 })
        : new Response("[]")
    );
    const response = await get();
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain("sitemap-employers");
  });

  it("reads every page of listed, unexpired jobs", async () => {
    stub((url) =>
      url.includes("offset=0") ? new Array(1000).fill(row) : [row]
    );
    const xml = await (await get("jobs")).text();
    expect(xml.match(/<loc>/g)).toHaveLength(1001);
    expect(xml).toContain("<lastmod>2026-12-20</lastmod>");
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain("listed=is.true");
    expect(urls[0]).toContain("valid_until.gte.");
  });

  it("offers a landing page only when it has enough jobs", () => {
    const updated_at = row.updated_at;
    const job = { updated_at, country: "NZ", category: "tourism", perks: ["ski"] };
    const thin = { updated_at, country: "AU", category: "retail", perks: [] };
    expect(landingPages([job, job, job, thin])).toEqual(
      [
      "/jobs/category/tourism",
      "/jobs/category/tourism/in/new-zealand",
      "/jobs/in/new-zealand",
      "/jobs/with/ski",
      "/jobs/with/ski/in/new-zealand",
    ].map((path) => ({ path, lastmod: updated_at })));
  });

  it("dates every address, and the index by its newest page", async () => {
    stub((url) => (/\/(jobs|listings|travel_logs)\?/.test(url) ? [row] : []));
    for (const part of [undefined, "static", "jobs", "listings", "travel"]) {
      const xml = await (await get(part)).text();
      const dates = xml.match(/<lastmod>\d{4}-\d\d-\d\d<\/lastmod>/g);
      expect(dates).toHaveLength(xml.match(/<loc>/g)?.length ?? -1);
    }
    expect(urls[0]).toContain("order=updated_at.desc");
  });

  it("asks crawlers to retry when the database is down", async () => {
    stub(() => [], 500);
    expect((await get("jobs")).status).toBe(503);
    expect((await get("constructor")).status).toBe(404);
    expect((await get("static")).status).toBe(200);
  });
});
