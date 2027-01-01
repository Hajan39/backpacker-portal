import { expect, it, vi } from "vitest";
import { byPathAndDay, syncSearchConsole } from "./search-console.ts";

const STARTED = new Date("2027-01-10T14:40:00Z");
const SITE = "https://www.backpackerportal.com";
const ENV = {
  SUPABASE_URL: "https://db.test",
  SUPABASE_SERVICE_ROLE_KEY: "service-key",
  GOOGLE_SEARCH_PROVIDER: "projects/1/locations/global/workloadIdentityPools/search-console/providers/github",
  GOOGLE_SEARCH_ACCOUNT: "reader@project.test",
  ACTIONS_ID_TOKEN_REQUEST_URL: "https://github.test/token?v=1",
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: "request-secret",
};
const DAY = { keys: ["2027-01-05", `${SITE}/guides`], clicks: 1, impressions: 20, position: 4 };
type Call = { url: string; token: string | null; body: Record<string, unknown> };
type Answer = (call: Call) => Response | undefined;

/** GitHub, Google and the database; `own` may answer first. */
async function run(own: Answer = () => undefined, env: Partial<typeof ENV> = ENV) {
  const calls: Call[] = [];
  const usual: Answer = ({ url, body }) => {
    const { host, pathname } = new URL(url);
    switch (host) {
      case "github.test":
        return Response.json({ value: "github-jwt" });
      case "sts.googleapis.com":
        return Response.json({ access_token: "federated" });
      case "iamcredentials.googleapis.com":
        return Response.json({ accessToken: "google-token" });
      case "searchconsole.googleapis.com":
        return Response.json({
          inspectionResult: { indexStatusResult: { verdict: "PASS", coverageState: "Submitted and indexed" } },
        });
      case "db.test":
        return pathname.endsWith("seo_paths_to_inspect") ? Response.json(["/", "/guides", "/jobs"]) : Response.json(null);
      default:
        if (pathname.endsWith("/sites")) {
          return Response.json({ siteEntry: [{ siteUrl: `${SITE}/` }, { siteUrl: "sc-domain:backpackerportal.com" }] });
        }
        return Response.json({
          rows: [(body.dimensions as string[])[0] === "query" ? { ...DAY, keys: ["farm work"] } : DAY],
        });
    }
  };
  const fetchImpl = vi.fn((input: string | URL | Request, init?: RequestInit) => {
    const call = {
      url: String(input),
      token: new Headers(init?.headers).get("authorization"),
      body: init?.body ? JSON.parse(String(init.body)) : {},
    };
    calls.push(call);
    const answer = own(call) ?? usual(call);
    return answer ? Promise.resolve(answer) : Promise.reject(new Error("no"));
  });
  const result = await syncSearchConsole(env as NodeJS.ProcessEnv, STARTED, {
    fetchImpl: fetchImpl as typeof fetch,
    sleep: () => Promise.resolve(),
  });
  const saved = calls.filter(({ url }) => /db\.test.*(save_|seo_runs|find_seo)/.test(url));
  return { ...result, calls, saved: saved.map(({ url, body }) => ({ to: url.split("/").at(-1), body })) };
}
const on = (part: string, status: number, body: unknown = { error: "github-jwt google-token" }): Answer =>
  ({ url }) => (url.includes(part) ? Response.json(body, { status }) : undefined);

it("gets in without a stored key and only to read", async () => {
  const { calls } = await run();
  const provider = `iam.googleapis.com/${ENV.GOOGLE_SEARCH_PROVIDER}`;
  expect(new URL(calls[0].url).searchParams.get("audience")).toBe(`https://${provider}`);
  expect(calls[0].token).toBe("Bearer request-secret");
  expect(calls[1].body).toMatchObject({ audience: `//${provider}`, subjectToken: "github-jwt" });
  expect(calls[2]).toMatchObject({
    token: "Bearer federated",
    body: { scope: ["https://www.googleapis.com/auth/webmasters.readonly"] },
  });
  // Google never gets the key of the database, and the database no token of Google.
  for (const { url, token } of calls.slice(3)) {
    expect(token).toBe(new URL(url).host === "db.test" ? "Bearer service-key" : "Bearer google-token");
  }
});

it("saves finished days, two windows to compare and the state in the index", async () => {
  const { saved, problems, inspected, calls } = await run();
  expect({ problems, inspected }).toEqual({ problems: [], inspected: 3 });
  expect(saved.map(({ to }) => to)).toEqual(["save_seo_search", "find_seo_chances", "save_seo_index", "find_seo_chances"]);
  expect(saved[0].body).toMatchObject({
    p_from: "2026-11-06",
    p_to: "2027-01-07",
    p_totals: { from: "2026-12-11", to: "2027-01-07", now: { clicks: 1 }, before: { impressions: 20 } },
    p_days: [{ path: "/guides", day: "2027-01-05", clicks: 1, impressions: 20, position: 4 }],
    p_queries: [{ query: "farm work", clicks: 1 }],
  });
  const windows = calls.filter(({ body }) => (body.dimensions as string[])?.length === 0);
  expect(windows.map(({ body }) => [body.startDate, body.endDate])).toEqual([
    ["2026-12-11", "2027-01-07"],
    ["2026-11-13", "2026-12-10"],
  ]);
  expect(calls.find(({ url }) => url.includes("searchAnalytics"))?.url).toContain("sc-domain%3Abackpackerportal.com");
});

it("joins addresses of one page", () => {
  const row = (address: string, impressions: number, position: number) => ({
    keys: ["2027-01-05", address], clicks: 1, impressions, position,
  });
  expect(byPathAndDay([row(`${SITE}/a?x=1`, 30, 2), row("http://backpackerportal.com/a", 10, 6)])).toEqual([
    { path: "/a", day: "2027-01-05", clicks: 2, impressions: 40, position: 3 },
  ]);
});

it("reads on when Google has more rows", async () => {
  const { calls, saved } = await run(({ url, body }) => {
    if (url.includes("searchAnalytics") && (body.dimensions as string[])[1] === "page") {
      const first = body.startRow === 0;
      return Response.json({
        rows: Array.from({ length: first ? 25_000 : 2 }, (_, n) => ({
          ...DAY, keys: ["2027-01-05", `${SITE}/${body.startRow}/${n}`],
        })),
      });
    }
  });
  expect(calls.filter(({ body }) => (body.dimensions as string[])?.[1] === "page")).toHaveLength(2);
  expect(saved[0].body.p_days).toHaveLength(25_002);
});

it.each([
  ["no identity from GitHub", on("github.test", 403), "github_identity_403"],
  ["a workflow Google does not know", on("sts.", 401), "google_identity_401"],
  ["no right to the account", on("iamcredentials", 403), "google_account_403"],
  ["an expired token", on("/sites", 401), "search_401"],
  ["no access to our site", on("/sites", 200, {}), "search_site_missing"],
])("with %s says it for both sources and changes nothing", async (_, own, problem) => {
  const { saved, problems } = await run(own);
  expect(problems).toEqual([problem]);
  expect(saved).toEqual(
    ["search", "index"].map((source) => ({
      to: "seo_runs",
      body: { source, started_at: STARTED.toISOString(), problem },
    }))
  );
});

it("needs its settings and GitHub", async () => {
  expect((await run(undefined, { ...ENV, GOOGLE_SEARCH_ACCOUNT: "" })).problems).toEqual(["settings_missing"]);
  expect((await run(undefined, { ...ENV, ACTIONS_ID_TOKEN_REQUEST_URL: "" })).problems).toEqual(["github_identity_missing"]);
});

it.each([
  ["a limit", on("searchAnalytics", 429), "search_429"],
  ["an outage", on("searchAnalytics", 503), "search_503"],
  ["an empty answer", on("searchAnalytics", 200, {}), "search_empty"],
  ["a lost connection", ({ url }: Call) => { if (url.includes("searchAnalytics")) { throw new Error("reset google-token"); } return undefined; }, "search_timeout"],
])("with %s in visits still saves the index", async (_, own, problem) => {
  const { saved, problems } = await run(own);
  expect(problems).toEqual([problem]);
  expect(saved.map(({ to }) => to)).toEqual(["seo_runs", "save_seo_index", "find_seo_chances"]);
  expect(saved[0].body).toMatchObject({ source: "search", problem });
});

it("without a right to ask about pages still saves visits", async () => {
  const { saved, problems, calls } = await run(on("searchconsole", 403));
  expect(problems).toEqual(["index_403"]);
  expect(saved.map(({ to }) => to)).toEqual(["save_seo_search", "find_seo_chances", "seo_runs"]);
  expect(calls.filter(({ url }) => url.includes("searchconsole")).length).toBeLessThanOrEqual(8);
});

it("keeps what it learned before a limit, and understands the other shape", async () => {
  const { saved, problems, inspected } = await run(({ url, body }) => {
    if (!url.includes("searchconsole")) {
      return undefined;
    }
    return body.inspectionUrl === `${SITE}/guides`
      ? Response.json({ inspectionResult: { verdict: "NEUTRAL", coverageState: "Crawled - currently not indexed", lastCrawlTime: "2027-01-02T00:00:00Z" } })
      : Response.json({}, { status: 429 });
  });
  expect({ problems, inspected }).toEqual({ problems: [], inspected: 1 });
  expect(saved[2].body.p_pages).toEqual([
    { path: "/guides", indexed: false, state: "Crawled - currently not indexed", google_canonical: null, crawled_at: "2027-01-02T00:00:00Z" },
  ]);
});

it("saves what it learned when Google is too slow for all pages", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: STARTED });
  const paths = Array.from({ length: 40 }, (_, n) => `/${n}`);
  const { saved, problems, inspected } = await run(({ url }) => {
    if (url.includes("urlInspection")) {
      vi.setSystemTime(Date.now() + 5 * 60_000);
    }
    return url.endsWith("seo_paths_to_inspect") ? Response.json(paths) : undefined;
  });
  vi.useRealTimers();
  expect(problems).toEqual([]);
  expect(inspected).toBeGreaterThan(0);
  expect(inspected).toBeLessThan(paths.length);
  expect(saved.map(({ to }) => to)).toContain("save_seo_index");
});

it("finds the work to do after each source, and says when that failed", async () => {
  const { saved } = await run();
  expect(saved.filter(({ to }) => to === "find_seo_chances").map(({ body }) => body)).toEqual(
    ["search", "index"].map((p_source) => ({ p_source, p_started: STARTED.toISOString() }))
  );
  const failed = await run(on("find_seo_chances", 400));
  expect(failed.problems).toEqual(["database_400", "database_400"]);
  expect(failed.saved.map(({ to }) => to)).toContain("save_seo_index");
});
