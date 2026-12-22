import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildJobParams,
  countryCode,
  parseJobQuery,
} from "../../api/_jobs.ts";
import { buildMeta, injectMeta } from "../../api/_seo.ts";
import landing from "../../api/jobs-landing.ts";
import mcp from "../../api/mcp.ts";
import { parseSalary } from "../shared/parsing-utils.ts";

const ID = "33333333-3333-4333-8333-333333333333";
const job = {
  id: ID,
  title: "Barista <script>alert(1)</script>",
  company: "Café [Co]",
  location: "Queenstown",
  country: "NZ",
  category: "hospitality",
  duration: "",
  perks: ["accommodation"],
  salary_amount: 25.5,
  salary_currency: "NZD",
  salary_frequency: "hourly",
  description: "Make coffee. ".repeat(20),
  apply_url: "https://example.com/apply",
  source: "adzuna",
  created_at: "2026-12-20T10:00:00Z",
  valid_until: "2027-01-20",
};

let requested: string[] = [];
function stubJobs(jobs: unknown[], status = 200) {
  vi.stubGlobal("fetch", async (url: string) => {
    requested.push(decodeURIComponent(url));
    return new Response(JSON.stringify(jobs), {
      status,
      headers: { "content-range": `0-0/${jobs.length}` },
    });
  });
}

beforeEach(() => {
  requested = [];
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const get = (query: string) =>
  landing(new Request(`https://site.test/api/jobs-landing?${query}`));

let caller = 0;
async function call(body: unknown, init: RequestInit = {}) {
  caller += 1;
  const res = await mcp(
    new Request("https://site.test/mcp", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
      headers: { "x-forwarded-for": `10.0.0.${caller}` },
      ...init,
    })
  );
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const tool = (name: string, args: unknown = {}) =>
  call({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  }).then((r) => r.body.result);

describe("job queries", () => {
  it.each([
    ["AU", "AU"],
    ["uk", "GB"],
    ["the United Kingdom", "GB"],
    ["new zealand", "NZ"],
    ["Narnia", null],
    ["", null],
  ])("country %j → %j", (input, expected) => {
    expect(countryCode(input)).toBe(expected);
  });

  it("only ever asks for listed, unexpired jobs", () => {
    const params = buildJobParams({});
    expect(params.get("listed")).toBe("is.true");
    expect(params.get("or")).toContain("valid_until.gte.");
  });

  it("drops filter syntax and unknown values", () => {
    const query = parseJobQuery(
      new URLSearchParams({
        q: 'x),listed.is.false,"(%*',
        category: "constructor",
        perks: "ski,evil,no-experience",
      })
    );
    expect(query.q).toBe("x listed.is.false");
    expect(query.category).toBeUndefined();
    expect(query.perks).toEqual(["ski", "no_experience"]);
  });

  it("caps the page size", () => {
    expect(buildJobParams({ limit: 9999 }).get("limit")).toBe("50");
    expect(buildJobParams({ limit: -5 }).get("limit")).toBe("1");
  });
});

describe("job pages", () => {
  it("renders a perk page for a country with escaped text", async () => {
    stubJobs([job]);
    const res = await get("type=perk&value=accommodation&country=new-zealand");
    const html = await res.text();
    expect(html).toContain("Jobs with accommodation in New Zealand</h1>");
    expect(html).toContain("NZD 25.5 per hour");
    expect(html).toContain("Jobs by Adzuna");
    expect(html).not.toContain("<script>alert");
    expect(requested[0]).toContain("country=eq.NZ");
    expect(requested[0]).toContain("perks=cs.{accommodation}");
  });

  it("sends an empty page to the board with the filter kept", async () => {
    stubJobs([]);
    const res = await get("type=country&value=japan");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("?country=JP");
  });

  it.each(["__proto__", "constructor", "atlantis"])(
    "does not build a page for %s",
    async (value) => {
      stubJobs([job]);
      expect((await get(`type=country&value=${value}`)).status).toBe(302);
      expect(requested).toHaveLength(0);
    }
  );

  it("exports JSON, Markdown and RSS, and reports failures", async () => {
    stubJobs([job]);
    const json = await (await get("format=json&country=NZ")).json();
    expect(json).toMatchObject({ total: 1, jobs: [{ id: ID, country: "NZ" }] });
    expect(await (await get("format=md")).text()).toContain("Café \\[Co\\]");
    expect(await (await get("format=rss")).text()).toContain("<item><title>");
    stubJobs([], 500);
    expect((await get("format=json")).status).toBe(503);
  });
});

describe("MCP server", () => {
  it("negotiates the version and lists read-only tools", async () => {
    const init = await call({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "1999-01-01" },
    });
    expect(init.body.result.protocolVersion).toBe("2025-06-18");
    const list = await call({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const tools = list.body.result.tools as {
      annotations: { readOnlyHint: boolean };
    }[];
    expect(tools).toHaveLength(4);
    expect(tools.every((t) => t.annotations.readOnlyHint)).toBe(true);
  });

  it("searches jobs and explains wrong arguments", async () => {
    stubJobs([job]);
    const ok = await tool("search_jobs", { country: "New Zealand", limit: 99 });
    expect(ok.structuredContent.jobs[0].url).toContain(ID);
    expect(requested[0]).toContain("limit=25");
    for (const args of [
      { country: "Narnia" },
      { perks: ["x"] },
      { limit: -1 },
      { query: 5 },
    ]) {
      expect((await tool("search_jobs", args)).isError).toBe(true);
    }
  });

  it("handles missing jobs, guides and outages", async () => {
    stubJobs([]);
    expect((await tool("get_job", { id: "1&select=*" })).isError).toBe(true);
    expect(requested).toHaveLength(0);
    const guide = await tool("travel_work_guides", { slug: "avoid-job-scams" });
    expect(guide.content[0].text).toContain("# ");
    stubJobs([], 500);
    expect((await tool("search_jobs")).content[0].text).toContain("unavailable");
  });

  it("follows the protocol for notifications and bad input", async () => {
    const note = { jsonrpc: "2.0", method: "notifications/initialized" };
    expect((await call(note)).status).toBe(202);
    expect((await call("{")).body.error.code).toBe(-32_700);
    expect((await call([])).body.error.code).toBe(-32_600);
    expect(
      (await call({ jsonrpc: "2.0", id: 1, method: "nope" })).body.error.code
    ).toBe(-32_601);
    const res = await mcp(new Request("https://site.test/mcp"));
    expect(res.status).toBe(405);
  });
});

describe("JobPosting markup", () => {
  const shell =
    '<head><title>x</title><meta name="robots" content="index, follow"></head><div id="root"></div>';

  it("states only what the advert says", () => {
    const meta = buildMeta("job", { ...job, listed: true }, ID);
    expect(meta?.jsonLd).not.toHaveProperty("employmentType");
    expect(meta?.jsonLd).toMatchObject({
      jobLocation: { address: { addressCountry: "NZ" } },
    });
  });

  it("is left out for cut-off or anonymous adverts", () => {
    const cut = { ...job, description: `${job.description} and…` };
    expect(buildMeta("job", cut, ID)?.jsonLd).toBeUndefined();
    expect(
      buildMeta("job", { ...job, company: "" }, ID)?.jsonLd
    ).toBeUndefined();
  });

  it("keeps hidden jobs out of the index", () => {
    const meta = buildMeta("job", { ...job, listed: false }, ID);
    const html = meta ? injectMeta(shell, meta) : "";
    expect(html).toContain('content="noindex, follow"');
    expect(html).not.toContain('content="index, follow"');
  });
});

describe("parseSalary", () => {
  it.each([
    ["Paid Position ($23,95)", 23.95],
    ["$1,000 per week", 1000],
    ["$24.50 per hour", 24.5],
  ])("%s", (text, amount) => {
    expect(parseSalary(text).amount).toBe(amount);
  });
});
