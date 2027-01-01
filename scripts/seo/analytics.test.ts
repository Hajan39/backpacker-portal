import { expect, it } from "vitest";
import { syncAnalytics } from "./analytics.ts";

const STARTED = new Date("2027-01-10T15:50:00Z");
const ENV = {
  SUPABASE_URL: "https://db.test",
  SUPABASE_SERVICE_ROLE_KEY: "service-key",
  GOOGLE_ANALYTICS_PROVIDER: "projects/1/locations/global/workloadIdentityPools/google-analytics/providers/github",
  GOOGLE_ANALYTICS_ACCOUNT: "reader@project.test",
  ACTIONS_ID_TOKEN_REQUEST_URL: "https://github.test/token?v=1",
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: "request-secret",
};
type Call = { host: string; to: string; token: string | null; body: Record<string, unknown> };
type Answer = (call: Call) => Response | undefined;
const row = (value: number, ...names: string[]) => ({
  dimensionValues: names.map((name) => ({ value: name })),
  metricValues: [{ value: String(value) }],
});

async function run(own: Answer = () => undefined, env: Partial<typeof ENV> = ENV) {
  const calls: Call[] = [];
  const usual: Answer = ({ host, body }) => {
    const dimensions = (body.dimensions as { name: string }[] | undefined)?.map(({ name }) => name) ?? [];
    switch (host) {
      case "github.test":
        return Response.json({ value: "github-jwt" });
      case "sts.googleapis.com":
        return Response.json({ access_token: "federated" });
      case "iamcredentials.googleapis.com":
        return Response.json({ accessToken: "google-token" });
      case "analyticsadmin.googleapis.com":
        return Response.json({ accountSummaries: [{ propertySummaries: [{ property: "properties/7" }] }] });
      case "analyticsdata.googleapis.com":
        if (dimensions.length === 0) {
          return Response.json({ rows: [row(900)] });
        }
        return Response.json({
          rows: dimensions.includes("eventName")
            ? [row(2, "20270105", "/guides", "sign_up"), row(3, "20270105", "/guides", "offer_made"), row(1, "20270105", "/guides", "job_apply_click")]
            : [row(40, "20270105", "/guides"), row(7, "20261201", "/"), row(5, "20270105", "(not set)")],
        });
      default:
        return Response.json(null);
    }
  };
  const fetchImpl = (input: string | URL | Request, init?: RequestInit) => {
    const { host, pathname } = new URL(String(input));
    const call = {
      host,
      to: pathname.split("/").at(-1) ?? "",
      token: new Headers(init?.headers).get("authorization"),
      body: init?.body ? JSON.parse(String(init.body)) : {},
    };
    calls.push(call);
    return Promise.resolve(own(call) ?? (usual(call) as Response));
  };
  const problem = await syncAnalytics(env as NodeJS.ProcessEnv, STARTED, {
    fetchImpl: fetchImpl as typeof fetch,
    sleep: () => Promise.resolve(),
  }).then(() => null, (error: Error) => error.message);
  return { problem, calls, saved: calls.filter(({ host }) => host === "db.test") };
}
const on = (host: string, status: number, body: unknown = {}): Answer =>
  (call) => (call.host.startsWith(host) ? Response.json(body, { status }) : undefined);

it("stores visits, sign-ups and answers by the page where they began", async () => {
  const { problem, calls, saved } = await run();
  expect(problem).toBeNull();
  expect(saved.map(({ to }) => to)).toEqual(["save_seo_visits", "find_seo_chances"]);
  expect(saved[0].body).toEqual({
    p_started: STARTED.toISOString(),
    p_from: "2026-11-06",
    p_to: "2027-01-07",
    p_totals: {
      from: "2026-12-11",
      to: "2027-01-07",
      now: { visits: 40, sign_ups: 2, answers: 4 },
      before: { visits: 7, sign_ups: 0, answers: 0 },
    },
    p_days: [
      { path: "/guides", day: "2027-01-05", visits: 40, sign_ups: 2, answers: 4 },
      { path: "/", day: "2026-12-01", visits: 7, sign_ups: 0, answers: 0 },
    ],
  });
  expect(saved[1].body.p_source).toBe("analytics");
  const asked = calls.filter(({ to }) => to === "7:runReport");
  expect(asked).toHaveLength(3);
  for (const { token, body } of asked) {
    expect(token).toBe("Bearer google-token");
    // Nothing that leads to a person is even asked for.
for (const { name } of body.dimensions as { name: string }[]) {
      expect(["date", "landingPage", "eventName"]).toContain(name);
    }
  }
  expect(calls[2].body.scope).toEqual(["https://www.googleapis.com/auth/analytics.readonly"]);
});

it("takes nobody from a search engine for an answer", async () => {
  const { problem, saved } = await run(({ host, body }) =>
    host === "analyticsdata.googleapis.com" && (body.dimensions as []).length > 0 ? Response.json({}) : undefined
  );
  expect(problem).toBeNull();
  expect(saved[0].body.p_days).toEqual([]);
});

it.each([
  ["a workflow Google does not know", on("sts.", 401), "google_identity_401"],
  ["an account without a property", on("analyticsadmin", 200), "analytics_property_missing"],
  ["two properties", on("analyticsadmin", 200, { accountSummaries: [{ propertySummaries: [{ property: "a" }, { property: "b" }] }] }), "analytics_property_unclear"],
  ["an expired token", on("analyticsdata", 401), "analytics_401"],
  ["a limit", on("analyticsdata", 429), "analytics_429"],
  ["an outage", on("analyticsdata", 503), "analytics_503"],
  ["no visit at all", on("analyticsdata", 200), "analytics_empty"],
])("with %s keeps what is stored and says why", async (_, own, expected) => {
  const { problem, saved } = await run(own);
  expect(problem).toBe(expected);
  expect(saved.map(({ to, body }) => [to, body.source, body.problem])).toEqual([["seo_runs", "analytics", expected]]);
});

it("needs its settings", async () => {
  expect((await run(undefined, { ...ENV, GOOGLE_ANALYTICS_ACCOUNT: "" })).problem).toBe("settings_missing");
});
