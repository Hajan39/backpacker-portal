import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isWorthASearchResult } from "../../api/_jobs";
import render from "../../api/render";
import sitemap from "../../api/sitemap";
import { jobSearchHref } from "../../src/utils/job-search";

/** What search engines and assistants get without running JavaScript. */

const SHELL =
  '<html><head><title>x</title><meta name="robots" content="index, follow"></head><body><div id="root"></div></body></html>';
const base = {
  company: "Orchard & Co",
  location: "Hastings",
  country: "NZ",
  category: "agriculture",
  description: "Work",
  perks: [] as string[],
  source: "adzuna",
  salary_amount: null,
  created_at: "2026-12-20T00:00:00Z",
  updated_at: "2026-12-20T00:00:00Z",
  listed: true,
};
const PICKER = { ...base, id: "picker", title: "Apple picker <b>" };
const RETAIL = { ...base, id: "retail", title: "Seasonal Retail Associate" };
let answers: Record<string, () => Response>;
let asked: string[];

beforeEach(() => {
  asked = [];
  answers = {
    jobs: () => Response.json([RETAIL, PICKER]),
    listings: () =>
      Response.json([
        {
          id: "van",
          title: "Toyota Hiace",
          description: "Runs",
          listing_locations: [{ city: "Perth", country: "Australia" }],
          listing_sales: [{ price: 4500, currency: "AUD" }],
        },
      ]),
  };
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const { host, pathname } = new URL(input);
      asked.push(pathname);
      return host === "db.test"
        ? answers[pathname.split("/").at(-1) ?? ""]()
        : new Response(SHELL);
    })
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const open = (query: string) =>
  render(new Request(`https://site.test/api/render?${query}`));

it("lists the newest jobs as text, without those nobody travels for", async () => {
  const response = await open("list=jobs");
  const html = await response.text();
  expect(asked).toContain("/pages/marketplace-jobs.html");
  expect(html).toContain('<div id="root"><article');
  expect(html).toContain(">Jobs for travellers</h1>");
  expect(html).toContain(
    'href="/marketplace/jobs/picker">Apple picker &lt;b&gt;</a>'
  );
  expect(html).toContain(">Orchard &amp; Co · Hastings");
  expect(html).not.toContain("/marketplace/jobs/retail");
  expect(html).toContain('href="/jobs/in/new-zealand"');
  expect(html).toContain('href="/jobs/category/agriculture"');
  expect(html).toContain('content="index, follow"');
  expect(response.headers.get("Cache-Control")).toContain("s-maxage=60");
});

it("lists what is for sale with price and place", async () => {
  const html = await (await open("list=listings")).text();
  expect(asked).toContain("/pages/marketplace-listings.html");
  expect(html).toContain(
    'href="/marketplace/listings/van">Toyota Hiace</a>'
  );
  expect(html).toContain(">4500 AUD · Perth, Australia<");
});

it("sends the page without adverts when the database does not answer", async () => {
  answers.jobs = () => new Response("", { status: 500 });
  const response = await open("list=jobs");
  expect(response.status).toBe(200);
  expect(await response.text()).toBe(SHELL);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect((await open("list=toString")).status).toBe(404);
});

it("does not take a search for the plain list", () => {
  const { rewrites } = JSON.parse(readFileSync("routes.json", "utf8")) as {
    rewrites: {
      source: string;
      destination: string;
      missing?: { type: string; key: string }[];
    }[];
  };
  const [plain, search] = rewrites.filter(
    ({ source }) => source === "/marketplace/jobs"
  );
  expect(plain.destination).toBe("/api/render?list=jobs");
  expect(search.missing).toBeUndefined();
  const every = jobSearchHref({
    q: "a",
    category: "a",
    location: "a",
    country: "NZ",
    duration: "a",
    perks: ["ski"],
  });
  expect(plain.missing?.map(({ key }) => key).sort()).toEqual(
    [...new URL(every, "https://site.test").searchParams.keys()].sort()
  );
});

it.each([
  ["Seasonal Retail Associate", {}, false],
  ["Seasonal Fulfillment and Receiving Support Associate, Ridgedale", {}, false],
  ["Senior Tax Accountant", {}, false],
  ["Snow Removal Operator", {}, false],
  ["Ski Resort Retail Assistant", {}, true],
  ["On Mountain Snow Removal", {}, true],
  ["Retail Assistant", { perks: ["accommodation"] }, true],
  ["Line Cook", {}, true],
  ["Guest Services Associate, Santa Monica", {}, true],
  ["Packhouse Workers", {}, true],
  ["Data Engineer", { source: "remoteok" }, false],
  ["Community Helper", { source: "remoteok" }, false],
  ["Retail Assistant", { source: null }, true],
])("%s %j is worth a search result: %s", (title, values, expected) => {
  expect(isWorthASearchResult({ title, source: "adzuna", ...values })).toBe(
    expected
  );
});

it("keeps an everyday job open to people, away from search engines", async () => {
  answers.jobs = () => Response.json([RETAIL]);
  const response = await open("type=job&id=retail");
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(html).toContain("Seasonal Retail Associate");
  expect(html).toContain('content="noindex, follow"');
  expect(html).not.toContain('content="index, follow"');

  answers.jobs = () => Response.json([RETAIL, PICKER]);
  const xml = await (
    await sitemap(new Request("https://site.test/api/sitemap?part=jobs"))
  ).text();
  expect(xml).toContain("/marketplace/jobs/picker");
  expect(xml).not.toContain("/marketplace/jobs/retail");
});
