import { expect, it } from "vitest";
import { syncSpeed } from "./speed.ts";

const STARTED = new Date("2027-01-10T16:50:00Z");
const ENV = {
  SUPABASE_URL: "https://db.test",
  SUPABASE_SERVICE_ROLE_KEY: "service-key",
  GOOGLE_SPEED_PROVIDER: "projects/1/locations/global/workloadIdentityPools/page-speed/providers/github",
  GOOGLE_SPEED_ACCOUNT: "speed@project.test",
  ACTIONS_ID_TOKEN_REQUEST_URL: "https://github.test/token?v=1",
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: "request-secret",
};
const METRICS = {
  LARGEST_CONTENTFUL_PAINT_MS: { percentile: 2600 },
  INTERACTION_TO_NEXT_PAINT: { percentile: 150 },
  CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 12 },
};
const answer = (shown: number, more: object = {}) => ({
  lighthouseResult: {
    categories: { performance: { score: 0.71 } },
    audits: {
      "largest-contentful-paint": { numericValue: shown },
      "total-blocking-time": { numericValue: 80.4 },
      "cumulative-layout-shift": { numericValue: 0.01234 },
    },
  },
  ...more,
});
const broken = { lighthouseResult: { runtimeError: { code: "NO_FCP" } } };
type Speed = (path: string, round: number) => Response;

async function run(speed: Speed, { env = ENV, paths = ["/", "/jobs"] }: { env?: Partial<typeof ENV>; paths?: string[] } = {}) {
  const saved: { to: string; body: Record<string, unknown> }[] = [];
  const asked: string[] = [];
  const fetchImpl = (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const answerTo = (): Response => {
      switch (url.host) {
        case "github.test":
          return Response.json({ value: "github-jwt" });
        case "sts.googleapis.com":
          return Response.json({ access_token: "federated" });
        case "iamcredentials.googleapis.com":
          return Response.json({ accessToken: "google-token" });
        case "www.googleapis.com": {
          expect(new Headers(init?.headers).get("authorization")).toBe("Bearer google-token");
          expect(url.searchParams.get("strategy")).toBe("MOBILE");
          const page = new URL(url.searchParams.get("url") ?? "");
          expect(page.host).toBe("www.backpackerportal.com");
          asked.push(page.pathname);
          return speed(page.pathname, asked.filter((path) => path === page.pathname).length);
        }
        default: {
          const to = url.pathname.split("/").at(-1) ?? "";
          if (to === "seo_paths_to_measure") {
            return Response.json(paths);
          }
          saved.push({ to, body: JSON.parse(String(init?.body)) });
          return Response.json(null);
        }
      }
    };
    return Promise.resolve(answerTo());
  };
  const problem = await syncSpeed(env as NodeJS.ProcessEnv, STARTED, {
    fetchImpl: fetchImpl as typeof fetch,
    sleep: () => Promise.resolve(),
  }).then(() => null, (error: Error) => error.message);
  return { problem, saved, asked };
}

it("stores the better of two tests and what visitors saw", async () => {
  const { problem, saved, asked } = await run((path, round) =>
    Response.json(
      answer(round === 1 ? 5000.6 : 3000.4, {
        loadingExperience: { metrics: METRICS, origin_fallback: path === "/jobs" },
        originLoadingExperience: { metrics: METRICS },
      })
    )
  );
  expect(problem).toBeNull();
  expect(asked).toEqual(["/", "/jobs", "/", "/jobs"]);
  const test = { test_score: 71, test_shown_ms: 3000, test_blocked_ms: 80, test_shift: 0.012 };
  const real = { real_shown_ms: 2600, real_answer_ms: 150, real_shift: 0.12 };
  expect(saved).toEqual([
    {
      to: "save_seo_speed",
      body: {
        p_started: STARTED.toISOString(),
        p_totals: { pages: 2, site: real },
        p_pages: [
          { path: "/", ...test, ...real },
          // The numbers of the whole site are not those of this page.
          { path: "/jobs", ...test, real_shown_ms: null, real_answer_ms: null, real_shift: null },
        ],
      },
    },
  ]);
});

it("goes on when one page cannot be tested", async () => {
  const { problem, saved } = await run((path) =>
    path === "/" ? Response.json(broken) : Response.json(answer(2000))
  );
  expect(problem).toBeNull();
  expect(saved[0].body.p_pages).toHaveLength(1);
  expect(saved[0].body.p_totals).toEqual({
    pages: 1,
    site: { real_shown_ms: null, real_answer_ms: null, real_shift: null },
  });
});

it.each([
  ["a switched off service", () => new Response(null, { status: 403 }), "speed_403", 1],
  ["a limit", () => new Response(null, { status: 429 }), "speed_429", 2],
  ["an outage", () => new Response(null, { status: 500 }), "speed_500", 8],
  ["tests that all fail", () => Response.json(broken), "speed_empty", 4],
])("with %s keeps what is stored and says why", async (_, speed, expected, requests) => {
  const { problem, saved, asked } = await run(speed);
  expect(problem).toBe(expected);
  expect(asked).toHaveLength(requests);
  expect(saved.map(({ to, body }) => [to, body.source, body.problem])).toEqual([["seo_runs", "speed", expected]]);
});

it("says when there is nothing to measure or set", async () => {
  const fine: Speed = () => Response.json(answer(1));
  expect((await run(fine, { paths: [] })).problem).toBe("speed_no_pages");
  expect((await run(fine, { env: { ...ENV, GOOGLE_SPEED_ACCOUNT: "" } })).problem).toBe("settings_missing");
});
