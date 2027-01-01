/**
 * Asks PageSpeed Insights of Google once a week how fast a few of our pages open
 * (docs/seo.md). It returns two things: a test on a slow phone, and real visitors of
 * Chrome when there are enough of them.
 */
import { pathToFileURL } from "node:url";
import type { FetchDeps } from "../shared/http.ts";
import { askGoogle, googleToken } from "./google-access.ts";
import {
  callDatabase,
  codeOf,
  databaseFrom,
  noteProblem,
  SeoProblem,
} from "./store.ts";

const SITE = "https://www.backpackerportal.com";
const API = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
/** It lets Google see who asks, so that the daily limit is ours. No right to any data. */
const SCOPE = "openid";
/** A test of one page takes Google up to a minute. */
const PATIENCE_MS = 100_000;
/** Google repeats a fresh answer, so the second look comes after all the other pages. */
const ROUNDS = 2;
/** These would be the same for every page. */
const HOPELESS = /_(400|401|403|429)$/;

type Real = Record<string, { percentile?: number } | undefined>;
type Visitors = { metrics?: Real; origin_fallback?: boolean };
type Answer = {
  loadingExperience?: Visitors;
  originLoadingExperience?: Visitors;
  lighthouseResult?: {
    runtimeError?: { code?: string };
    categories?: { performance?: { score?: number | null } };
    audits?: Record<string, { numericValue?: number } | undefined>;
  };
};

const realOf = (metrics: Real = {}) => ({
  real_shown_ms: metrics.LARGEST_CONTENTFUL_PAINT_MS?.percentile ?? null,
  real_answer_ms: metrics.INTERACTION_TO_NEXT_PAINT?.percentile ?? null,
  // Google sends hundredths here.
  real_shift:
    metrics.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile === undefined
      ? null
      : metrics.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100,
});

/** Nothing when the test itself failed, which happens now and then. */
function measured(path: string, answer: Answer) {
  const { runtimeError, categories, audits } = answer.lighthouseResult ?? {};
  const score = categories?.performance?.score;
  const shown = audits?.["largest-contentful-paint"]?.numericValue;
  const blocked = audits?.["total-blocking-time"]?.numericValue;
  const shift = audits?.["cumulative-layout-shift"]?.numericValue;
  if (
    (runtimeError?.code && runtimeError.code !== "NO_ERROR") ||
    typeof score !== "number" ||
    shown === undefined ||
    blocked === undefined ||
    shift === undefined
  ) {
    return null;
  }
  const { metrics, origin_fallback } = answer.loadingExperience ?? {};
  return {
    path,
    test_score: Math.round(score * 100),
    test_shown_ms: Math.round(shown),
    test_blocked_ms: Math.round(blocked),
    test_shift: Math.round(shift * 1000) / 1000,
    // Numbers of the whole site must not pass for those of one page.
    ...realOf(origin_fallback ? {} : metrics),
  };
}
type Measured = NonNullable<ReturnType<typeof measured>>;

async function measureAll(paths: string[], token: string, deps: FetchDeps) {
  const best = new Map<string, Measured>();
  let site: ReturnType<typeof realOf> | null = null;
  let problem = "speed_empty";
  // One after the other: the test of one page must not slow down another.
  for (const path of Array.from({ length: ROUNDS }, () => paths).flat()) {
    const url = `${API}?${new URLSearchParams({
      url: new URL(path, SITE).href,
      strategy: "MOBILE",
      category: "PERFORMANCE",
    })}`;
    const answer = await askGoogle<Answer>(url, { token }, "speed", {
      timeoutMs: PATIENCE_MS,
      ...deps,
    }).catch((error: unknown) => {
      problem = codeOf(error);
      if (HOPELESS.test(problem)) {
        throw error;
      }
      return null;
    });
    const page = answer && measured(path, answer);
    if (!page) {
      continue;
    }
    site = realOf(answer.originLoadingExperience?.metrics);
    const known = best.get(path);
    if (!known || page.test_shown_ms < known.test_shown_ms) {
      best.set(path, page);
    }
  }
  // Half of the pages would close findings nobody looked at.
  if (best.size === 0 || best.size < paths.length / 2) {
    throw new SeoProblem(problem);
  }
  return { pages: [...best.values()], site };
}

export async function syncSpeed(
  env: NodeJS.ProcessEnv,
  started: Date,
  deps: FetchDeps = {}
): Promise<void> {
  const database = databaseFrom(env);
  try {
    const { GOOGLE_SPEED_PROVIDER: provider } = env;
    const { GOOGLE_SPEED_ACCOUNT: account } = env;
    if (!(provider && account)) {
      throw new SeoProblem("settings_missing");
    }
    const answer = await callDatabase(
      database,
      "rpc/seo_paths_to_measure",
      {},
      deps
    );
    const paths = (await answer.json()) as string[];
    if (paths.length === 0) {
      throw new SeoProblem("speed_no_pages");
    }
    const token = await googleToken(
      { provider, account, scope: SCOPE },
      env,
      deps
    );
    const { pages, site } = await measureAll(paths, token, deps);
    await callDatabase(
      database,
      "rpc/save_seo_speed",
      {
        p_started: started.toISOString(),
        p_totals: { pages: pages.length, site },
        p_pages: pages,
      },
      deps
    );
  } catch (error) {
    const problem = codeOf(error);
    await noteProblem(database, "speed", started, problem, deps);
    throw new SeoProblem(problem);
  }
}

async function main(): Promise<void> {
  await syncSpeed(process.env, new Date());
  console.log("Speed is stored.");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error: unknown) => {
    console.error(codeOf(error));
    process.exitCode = 1;
  });
}
