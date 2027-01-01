import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildMeta } from "../../api/_seo";
import landing from "../../api/jobs-landing";
import sitemap from "../../api/sitemap";
import { publicPages } from "../../scripts/build/boot-screen";
import { headersFor } from "../../server/rules";
import { LEGAL_UPDATED } from "../../src/settings/legal-texts";

const { rewrites } = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  rewrites: { source: string; destination: string }[];
};

/** The rules of robots.txt by the name of the crawler. */
function robotsGroups() {
  const groups = new Map<string, string[]>();
  let names: string[] = [];
  let open = false;
  for (const line of readFileSync("public/robots.txt", "utf8").split("\n")) {
    const [, key, value] = line.match(/^([\w-]+):\s*(.*)$/) ?? [];
    if (key === "User-agent") {
      names = open ? [...names, value] : [value];
      open = true;
      groups.set(value, []);
    } else if (key) {
      open = false;
      if (key === "Disallow") {
        for (const name of names) {
          groups.get(name)?.push(value);
        }
      }
    }
  }
  return groups;
}

describe("robots.txt", () => {
  it.each([...robotsGroups()])("keeps %s out of private parts", (name, rules) => {
    const blocked = (path: string) => rules.some((rule) => path.startsWith(rule));
    for (const path of ["/admin", "/admin/members", "/me/messages", "/auth/callback", "/api/notify"]) {
      expect(blocked(path), path).toBe(true);
    }
    // A search engine has to read "noindex" on a profile to obey it. Members
    // allow profiles to search engines only, not to AI.
    const search = ["*", "Googlebot", "Bingbot"].includes(name);
    expect(blocked("/users/1")).toBe(!search);
    for (const path of ["/", "/marketplace/jobs/1", "/cs/guides"]) {
      expect(blocked(path), path).toBe(false);
    }
  });
});

it("keeps every address that sends only the empty app out of the index", () => {
  const sources = rewrites
    .filter(({ destination }) => destination === "/app.html")
    .map(({ source }) => source.replace(/:\w+/g, "1"));
  const open = ["/app.html", ...sources].filter(
    (path) => !headersFor(path).get("X-Robots-Tag")?.includes("noindex")
  );
  expect(open).toEqual([]);
  for (const path of ["/", "/faq", "/rides", "/stays", "/travel-logs", "/travel-logs/1", "/users/1", "/questions/1", "/guides"]) {
    expect(headersFor(path).get("X-Robots-Tag"), path).toBeNull();
  }
});

it("gives public pages a heading and a sentence without JavaScript", () => {
  const pages = publicPages('<head></head><body><div id="root"></div></body>');
  expect(pages["/faq"]).toContain(">Frequently asked questions</h1>");
  expect(pages["/safety"]).toContain(">Safety on the road</h1>");
  // The function writes the newest adverts into these two.
  for (const path of ["/marketplace/jobs", "/marketplace/listings"]) {
    expect(pages[path]).toContain('<div id="root"></div>');
  }
});

describe("the markup of a job", () => {
  const job = {
    title: "Fruit picker",
    company: "Mock Orchard",
    location: "Hastings",
    country: "NZ",
    category: "agriculture",
    description: "Pick apples and pack them. ".repeat(10),
    listed: true,
    created_at: "2026-12-20T10:00:00Z",
    valid_until: "2999-01-20",
    salary_amount: 25,
    salary_currency: "NZD",
    salary_frequency: "hourly",
  };
  const meta = (change: object) => buildMeta("job", { ...job, ...change }, "1");

  it("states the advert", () => {
    expect(meta({})?.noindex).toBe(false);
    expect(meta({})?.jsonLd).toMatchObject({
      datePosted: "2026-12-20",
      validThrough: "2999-01-20",
      hiringOrganization: { name: "Mock Orchard" },
      baseSalary: { value: { unitText: "HOUR" } },
    });
  });

  it.each([
    ["no country", { country: null }],
    ["remote work without a country", { category: "remote", country: null }],
    ["no date", { created_at: null }],
  ])("is left out with %s", (_, change) => {
    expect(meta(change)?.jsonLd).toBeUndefined();
    expect(meta(change)?.noindex).toBe(false);
  });

  it("does not guess whether the pay is for an hour", () => {
    expect(meta({ salary_frequency: null })?.jsonLd).not.toHaveProperty("baseSalary");
  });

  it("ends with the advert, which leaves the index", () => {
    const expired = meta({ valid_until: "2020-01-01" });
    expect(expired?.jsonLd).toBeUndefined();
    expect(expired?.noindex).toBe(true);
  });
});

describe("a page of jobs", () => {
  const answer = (rows: number, status = 200) =>
    vi.stubGlobal("fetch", () =>
      Promise.resolve(
        Response.json(
          Array.from({ length: rows }, (_, i) => ({ id: `${i}`, title: "Picker", description: "Apples" })),
          { status, headers: { "content-range": `0-0/${rows}` } }
        )
      )
    );
  const open = () =>
    landing(new Request("https://site.test/api/jobs-landing?type=country&value=australia"));

  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    [2, "noindex, follow"],
    [3, "index, follow"],
  ])("with %i jobs says %s, like the sitemap", async (rows, robots) => {
    answer(rows);
    expect(await (await open()).text()).toContain(`content="${robots}"`);
  });

  it("asks search engines to come back when the database fails", async () => {
    answer(0, 500);
    const response = await open();
    expect(response.status).toBe(503);
    expect(response.headers.get("Retry-After")).toBe("300");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.text()).toContain('href="/marketplace/jobs"');
  });

  it.each([
    ["privacy-policy", LEGAL_UPDATED.privacy],
    ["terms-of-service", LEGAL_UPDATED.terms],
    ["cookies", LEGAL_UPDATED.cookies],
  ])("the sitemap knows when %s changed", async (name, changed) => {
    answer(0);
    const xml = await (await sitemap(new Request("https://site.test/api/sitemap?part=static"))).text();
    expect(xml).toContain(`/legal/${name}</loc><lastmod>${changed}</lastmod>`);
  });
});

it("does not stop a deployment when Vercel has no browser to prerender with", () => {
  // Vercel runs this script for functions on Node, besides its buildCommand.
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
  expect(scripts["vercel-build"]).toMatch(/\(npm run prerender \|\| echo .*\)$/);
});
