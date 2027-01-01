import { globSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { RULES } from "../../src/components/admin/seo-texts.ts";
import { checkPages, runCheck, totalsOf } from "./check-pages.ts";
import { BROKEN, type PageFacts, readPage } from "./page-facts.ts";
import { closedByRobots, findingsIn, priorityOf } from "./page-rules.ts";

const SITE = "https://www.backpackerportal.com";
const html = ({ path = "/", title = "Work &amp; travel", extra = "", body = "word ".repeat(150) } = {}) =>
  `<html><head><title>${title}</title><meta content="A long enough description of what this page is good for, ${path}" name="description"><link rel="canonical" href="${SITE}${path}">${extra}</head><body><script>const no = "text";</script><main>${body}</main></body></html>`;
const page = (facts: Partial<PageFacts> = {}): PageFacts => ({
  path: "/a",
  section: "static",
  status: 200,
  title: "Title",
  description: "Long enough to say what somebody finds on this page.",
  canonical: `${SITE}${facts.path ?? "/a"}`,
  indexable: true,
  words: 300,
  structured_data: [],
  ...facts,
});
const many = (count: number, facts: (n: number) => Partial<PageFacts>) =>
  Array.from({ length: count }, (_, n) =>
    page({ path: `/${n}`, title: `T${n}`, description: `${n}: ${"long ".repeat(20)}`, ...facts(n) })
  );
const names = (pages: PageFacts[]) => findingsIn(pages, SITE).map(({ rule }) => rule);

describe("a page", () => {
  const at = { path: "/", section: "static", status: 200 } as const;
  it("is read as a search engine gets it", () => {
    expect(
      readPage(at, html({ extra: '<script type="application/ld+json">{"@graph":[{"@type":"WebSite"}]}</script>' }))
    ).toMatchObject({
      title: "Work & travel",
      canonical: `${SITE}/`,
      indexable: true,
      words: 150,
      structured_data: ["WebSite"],
    });
  });
  it("may forbid search engines in the page or in a header", () => {
    expect(readPage(at, html({ extra: '<meta name="robots" content="noindex, follow">' })).indexable).toBe(false);
    expect(readPage(at, html(), "noindex").indexable).toBe(false);
  });
  it("may carry structured data nobody can read", () => {
    for (const json of ["{oops", "{}", "null"]) {
      const extra = `<script type="application/ld+json">${json}</script>`;
      expect(readPage(at, html({ extra })).structured_data).toEqual([BROKEN]);
    }
  });
  it("has words in languages without spaces too", () => {
    expect(readPage(at, html({ body: "在新西兰打工度假" })).words).toBeGreaterThan(2);
  });
});

describe("findings", () => {
  it("are none on pages in order", () => {
    expect(findingsIn(many(10, () => ({})), SITE)).toEqual([]);
    expect(names([page({ path: "/", canonical: SITE })])).toEqual([]);
  });
  it("join the pages with the same problem", () => {
    const [found, ...more] = findingsIn(many(40, (n) => (n < 7 ? { indexable: false } : {})), SITE);
    expect(more).toEqual([]);
    expect(found).toMatchObject({ rule: "noindex", effect: "blocks", priority: 1, pages: 7, total: 40 });
    expect(found.examples).toHaveLength(5);
  });
  it("are urgent only when much of our own site is closed", () => {
    expect(priorityOf("blocks", "static", 0.5)).toBe(0);
    expect(priorityOf("blocks", "static", 0.01)).toBe(1);
    expect(priorityOf("blocks", "jobs", 1)).toBe(1);
    expect(priorityOf("blocks", "jobs", 0.05)).toBe(2);
    for (const share of [0.01, 1]) {
      expect(priorityOf("unsure", "static", share)).toBe(3);
    }
  });
  it("say nothing about a few adverts that ended meanwhile", () => {
    const jobs = (gone: number) =>
      many(200, (n) => ({
        section: "jobs",
        structured_data: ["JobPosting"],
        ...(n < gone ? { status: 404, canonical: "" } : {}),
      }));
    expect(names(jobs(3))).toEqual([]);
    expect(names(jobs(30))).toEqual(["not_open"]);
  });
  it("judge a short description by its language", () => {
    const text = "在新西兰打工度假的签证税务季节和第一份工作的完整指南说明";
    expect(names([page({ description: text })])).toEqual([]);
    expect(names([page({ description: "Work" })])).toEqual(["description_short"]);
  });
  it("count pages that say the same", () => {
    const same = many(4, (n) => (n < 2 ? { title: "Same" } : {}));
    expect(findingsIn(same, SITE)).toMatchObject([{ rule: "title_same", pages: 2, priority: 2 }]);
  });
  it("have words in the administration", () => {
    const rules = [...readFileSync("scripts/seo/page-rules.ts", "utf8").matchAll(/rule: "(\w+)"/g)].map(([, name]) => name);
    expect(rules.length).toBeGreaterThan(10);
    expect(rules.filter((name) => !RULES[name])).toEqual([]);
  });
});

describe("robots.txt", () => {
  const pages = [page({ path: "/jobs/in/canada" }), page({ path: "/guides" })];
  const closed = (robots: string) => closedByRobots(robots, pages)[0]?.examples ?? [];
  it("closes a page only to everybody, and the longer rule wins", () => {
    expect(closed("User-agent: *\nDisallow: /\n")).toEqual(["/jobs/in/canada", "/guides"]);
    expect(closed("User-agent: *\nDisallow: /jobs # no\nAllow: /jobs/in\n")).toEqual([]);
    expect(closed("User-agent: *\nDisallow: /*/in/\n")).toEqual(["/jobs/in/canada"]);
    expect(closed("User-agent: BadBot\nDisallow: /\n\nUser-agent: *\nDisallow:\n")).toEqual([]);
    expect(closed("User-agent: BadBot\nUser-agent: *\nDisallow: /guides\n")).toEqual(["/guides"]);
  });
  it("of ours closes nothing", () => {
    expect(closed(readFileSync("public/robots.txt", "utf8"))).toEqual([]);
  });
});

describe("a run", () => {
  const PATHS = { static: ["/"], landing: ["/jobs/in/canada"], jobs: ["/marketplace/jobs/1"] };
  const DATABASE = { url: "https://db.test", key: "secret-key" };
  const STARTED = new Date("2027-01-03T12:20:00Z");
  /** The site and the database; `answers` replaces what one address says. */
  function world(answers: Record<string, () => Response | Promise<Response>> = {}) {
    const written: { path: string; body: Record<string, unknown> }[] = [];
    const fetchImpl = vi.fn((input: string | URL | Request, init?: RequestInit) => {
      const { origin, pathname } = new URL(String(input));
      if (answers[pathname]) {
        return Promise.resolve(answers[pathname]());
      }
      if (origin === DATABASE.url) {
        written.push({ path: pathname, body: JSON.parse(String(init?.body)) });
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      const section = pathname.match(/^\/sitemap-(\w+)\.xml$/)?.[1] as keyof typeof PATHS;
      if (section) {
        return Promise.resolve(new Response(PATHS[section].map((path) => `<loc>${SITE}${path}</loc>`).join("")));
      }
      return Promise.resolve(new Response(pathname === "/robots.txt" ? "User-agent: *\nAllow: /" : html({ path: pathname })));
    });
    return { written, deps: { fetchImpl: fetchImpl as typeof fetch, sleep: () => Promise.resolve() } };
  }

  it("saves every page at once", async () => {
    const { written, deps } = world();
    const { totals } = await runCheck(DATABASE, STARTED, deps);
    expect(totals).toEqual({ static: 1, landing: 1, jobs: 1 });
    expect(written).toHaveLength(1);
    expect(written[0].path).toBe("/rest/v1/rpc/save_seo_pages");
    expect(written[0].body).toMatchObject({ p_started: STARTED.toISOString(), p_totals: totals });
    expect(written[0].body.p_pages).toHaveLength(3);
  });
  it("tries a page again before it believes an error", async () => {
    let asked = 0;
    const { deps } = world({
      "/jobs/in/canada": () => new Response(html({ path: "/jobs/in/canada" }), { status: (asked += 1) === 1 ? 503 : 200 }),
    });
    const { pages } = await checkPages({}, deps);
    expect(totalsOf(pages).landing).toBe(1);
    expect(asked).toBe(2);
  });
  it.each([
    ["an outage", { "/": () => new Response("", { status: 503 }) }, "site_unreachable"],
    ["a timeout", { "/": () => Promise.reject(new Error("timeout at 10.0.0.1")) }, "site_unreachable"],
    ["a limit", { "/": () => new Response("", { status: 429 }) }, "site_unreachable"],
    ["an empty sitemap", { "/sitemap-jobs.xml": () => new Response("") }, "sitemap_jobs"],
    ["a foreign sitemap", { "/sitemap-jobs.xml": () => new Response("<loc>https://evil.test/a</loc>") }, "sitemap_foreign"],
    ["no robots.txt", { "/robots.txt": () => new Response("", { status: 404 }) }, "robots_unreachable"],
    ["a wrong key", { "/rest/v1/rpc/save_seo_pages": () => new Response("JWT secret-key", { status: 401 }) }, "database_401"],
  ])("with %s keeps the old findings and says why", async (_, answers, problem) => {
    const { written, deps } = world(answers);
    await expect(runCheck(DATABASE, STARTED, deps)).rejects.toThrow(new Error(problem));
    expect(written).toEqual([
      { path: "/rest/v1/seo_runs", body: { source: "pages", started_at: STARTED.toISOString(), problem } },
    ]);
  });
});

describe("the scripts", () => {
  it("print no address, text or key, because their logs are public", () => {
    const code = globSync("scripts/seo/*.ts")
      .filter((file) => !file.endsWith(".test.ts"))
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");
    const printed = [...code.matchAll(/console\.\w+\(([\s\S]*?)\);/g)].map(
      ([, what]) => what
    );
    expect(printed).toHaveLength(12);
    for (const what of printed) {
      expect(what).not.toMatch(
        /path|examples|title|key|url|body|token|clicks|impressions|query/i
      );
    }
  });
  it("cannot be started or read through an address of the site", () => {
    const files = globSync(["api/**/*.ts", "server/**/*.ts", "middleware.ts"]);
    expect(files.length).toBeGreaterThan(10);
    expect(
      files.filter((file) =>
        /seo_(runs|pages|findings|changes|search|index|paths|visit)|save_seo|find_seo|store_seo|scripts\/seo/.test(
          readFileSync(file, "utf8")
        )
      )
    ).toEqual([]);
  });
  it.each(["seo-check", "seo-search", "seo-analytics", "seo-speed", "seo-report"])(
    "start from %s.yml by the clock or by a person, with the least rights",
    (name) => {
      const workflow = readFileSync(`.github/workflows/${name}.yml`, "utf8");
      const triggers = workflow.slice(
        workflow.indexOf("\non:"),
        workflow.indexOf("\npermissions:")
      );
      expect(
        [...triggers.matchAll(/^ {2}(\w+):/gm)].map(([, one]) => one)
      ).toEqual(["schedule", "workflow_dispatch"]);
      expect(workflow).toMatch(/\npermissions:\n {2}contents: read\n/);
      expect(workflow).not.toMatch(/: write(?! # To prove to Google)/);
      expect(workflow).not.toMatch(/npm (ci|install)/);
    }
  );
});
