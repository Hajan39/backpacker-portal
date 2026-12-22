import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sitemap, { landingPaths } from "../../api/sitemap.ts";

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
    const job = { country: "NZ", category: "tourism", perks: ["ski"] };
    const thin = { country: "AU", category: "retail", perks: [] };
    expect(landingPaths([job, job, job, thin])).toEqual([
      "/jobs/category/tourism",
      "/jobs/category/tourism/in/new-zealand",
      "/jobs/in/new-zealand",
      "/jobs/with/ski",
      "/jobs/with/ski/in/new-zealand",
    ]);
  });

  it("asks crawlers to retry when the database is down", async () => {
    stub(() => [], 500);
    expect((await get("jobs")).status).toBe(503);
    expect((await get("constructor")).status).toBe(404);
    expect((await get("static")).status).toBe(200);
  });
});
