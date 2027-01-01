/**
 * Brings what Google Search Console knows about our pages into the database, once a
 * week (docs/seo.md). Visits and the state in the index are two sources: when one
 * fails, the other is still stored. The log is public: it holds no address, no
 * search and no number of visits.
 */
import { pathToFileURL } from "node:url";
import type { FetchDeps } from "../shared/http.ts";
import { askGoogle, googleToken } from "./google-access.ts";
import {
  callDatabase,
  codeOf,
  type Database,
  databaseFrom,
  noteProblem,
  SeoProblem,
} from "./store.ts";
import { windowsFrom } from "./windows.ts";

const HOST = "backpackerportal.com";
const SITE = `https://www.${HOST}`;
const API = "https://www.googleapis.com/webmasters/v3/sites";
const INSPECT =
  "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const MOST_ROWS = 25_000;
const MOST_QUERIES = 500;
/** Google allows 2000 a day for a site; the rest stays for people. */
const MOST_INSPECTED = 1800;
const AT_ONCE = 8;
/**
 * One answer can take Google many seconds. What is known by then is saved, before the
 * workflow is stopped (45 minutes) and the token ends (an hour).
 */
const ASKING_MS = 30 * 60_000;
const REFUSED = /_(401|403|429)$/;

type Row = {
  keys?: string[];
  clicks: number;
  impressions: number;
  position: number;
};
type Numbers = { clicks: number; impressions: number; position: number };
type Google = { token: string; site: string; deps: FetchDeps };

/** The whole domain when we have it, otherwise the address with www. */
async function findSite(token: string, deps: FetchDeps): Promise<string> {
  const { siteEntry = [] } = await askGoogle<{
    siteEntry?: { siteUrl: string }[];
  }>(API, { token }, "search", deps);
  const known = siteEntry.map(({ siteUrl }) => siteUrl);
  const site = [`sc-domain:${HOST}`, `${SITE}/`].find((one) =>
    known.includes(one)
  );
  if (!site) {
    throw new SeoProblem("search_site_missing");
  }
  return site;
}

async function rows(
  { token, site, deps }: Google,
  from: string,
  to: string,
  dimensions: string[],
  most = Number.POSITIVE_INFINITY
): Promise<Row[]> {
  const found: Row[] = [];
  const rowLimit = Math.min(MOST_ROWS, most);
  while (found.length < most) {
    const { rows: page = [] } = await askGoogle<{ rows?: Row[] }>(
      `${API}/${encodeURIComponent(site)}/searchAnalytics/query`,
      {
        token,
        body: {
          startDate: from,
          endDate: to,
          dimensions,
          rowLimit,
          startRow: found.length,
        },
      },
      "search",
      deps
    );
    found.push(...page);
    if (page.length < rowLimit) {
      break;
    }
  }
  return found;
}

const totalOf = ([row]: Row[]): Numbers => ({
  clicks: row?.clicks ?? 0,
  impressions: row?.impressions ?? 0,
  position: row?.position ?? 0,
});

/** The same page with another host or a question mark is one page to us. */
export function byPathAndDay(found: Row[]) {
  const days = new Map<string, Numbers & { path: string; day: string }>();
  for (const { keys = [], clicks, impressions, position } of found) {
    const [day, address] = keys;
    const path = new URL(address).pathname.slice(0, 500);
    const key = `${day} ${path}`;
    const known = days.get(key);
    const sum = impressions + (known?.impressions ?? 0);
    days.set(key, {
      path,
      day,
      clicks: clicks + (known?.clicks ?? 0),
      impressions: sum,
      position: known
        ? (known.position * known.impressions + position * impressions) / sum
        : position,
    });
  }
  return [...days.values()];
}

async function saveSearch(
  database: Database,
  google: Google,
  started: Date
): Promise<void> {
  const { from, to, nowFrom, beforeFrom, beforeTo } = windowsFrom(started);
  const days = byPathAndDay(await rows(google, from, to, ["date", "page"]));
  if (days.length === 0) {
    throw new SeoProblem("search_empty");
  }
  const queries = await rows(google, nowFrom, to, ["query"], MOST_QUERIES);
  const totals = {
    from: nowFrom,
    to,
    now: totalOf(await rows(google, nowFrom, to, [], 1)),
    before: totalOf(await rows(google, beforeFrom, beforeTo, [], 1)),
  };
  await callDatabase(
    database,
    "rpc/save_seo_search",
    {
      p_started: started.toISOString(),
      p_from: from,
      p_to: to,
      p_totals: totals,
      p_days: days,
      p_queries: queries.map(
        ({ keys = [], clicks, impressions, position }) => ({
          query: keys[0].slice(0, 300),
          clicks,
          impressions,
          position,
        })
      ),
    },
    google.deps
  );
  await findChances(database, "search", started, google.deps);
}

/** The rules over the numbers live in the database, next to the numbers. */
const findChances = (
  database: Database,
  source: string,
  started: Date,
  deps: FetchDeps
) =>
  callDatabase(
    database,
    "rpc/find_seo_chances",
    { p_source: source, p_started: started.toISOString() },
    deps
  );

type IndexStatus = {
  verdict?: string;
  coverageState?: string;
  googleCanonical?: string;
  lastCrawlTime?: string;
};

async function inspect({ token, site, deps }: Google, path: string) {
  const { inspectionResult: result = {} } = await askGoogle<{
    inspectionResult?: IndexStatus & { indexStatusResult?: IndexStatus };
  }>(
    INSPECT,
    { token, body: { inspectionUrl: SITE + path, siteUrl: site } },
    "index",
    deps
  );
  // The reference and the examples of Google disagree about this level.
  const status = result.indexStatusResult ?? result;
  if (!status.verdict) {
    throw new SeoProblem("index_unreadable");
  }
  return {
    path,
    indexed: status.verdict === "PASS",
    state: (status.coverageState ?? status.verdict).slice(0, 200),
    google_canonical: status.googleCanonical?.slice(0, 1000) ?? null,
    crawled_at: status.lastCrawlTime ?? null,
  };
}

async function saveIndex(
  database: Database,
  google: Google,
  started: Date
): Promise<number> {
  const answer = await callDatabase(
    database,
    "rpc/seo_paths_to_inspect",
    { p_most: MOST_INSPECTED },
    google.deps
  );
  const queue = ((await answer.json()) as string[]).values();
  const pages: Awaited<ReturnType<typeof inspect>>[] = [];
  let problem = "index_empty";
  let refused = false;
  const end = Date.now() + ASKING_MS;
  const work = async () => {
    for (const path of queue) {
      if (refused || Date.now() > end) {
        return;
      }
      try {
        pages.push(await inspect(google, path));
      } catch (error) {
        problem = codeOf(error);
        refused ||= REFUSED.test(problem);
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  // What we learned before a limit is true all the same. The rest comes first next time.
  if (pages.length === 0) {
    throw new SeoProblem(problem);
  }
  await callDatabase(
    database,
    "rpc/save_seo_index",
    { p_started: started.toISOString(), p_pages: pages },
    google.deps
  );
  await findChances(database, "index", started, google.deps);
  return pages.length;
}

/** The problems of both sources; none when all went well. */
export async function syncSearchConsole(
  env: NodeJS.ProcessEnv,
  started: Date,
  deps: FetchDeps = {}
): Promise<{ inspected: number; problems: string[] }> {
  const database = databaseFrom(env);
  const problems: string[] = [];
  let inspected = 0;
  const step = async (sources: string[], work: () => Promise<void>) => {
    try {
      await work();
    } catch (error) {
      const problem = codeOf(error);
      problems.push(problem);
      for (const source of sources) {
        await noteProblem(database, source, started, problem, deps);
      }
    }
  };
  let google: Google | undefined;
  await step(["search", "index"], async () => {
    const { GOOGLE_SEARCH_PROVIDER: provider, GOOGLE_SEARCH_ACCOUNT: account } =
      env;
    if (!(provider && account)) {
      throw new SeoProblem("settings_missing");
    }
    const token = await googleToken(
      { provider, account, scope: SCOPE },
      env,
      deps
    );
    google = { token, site: await findSite(token, deps), deps };
  });
  if (google) {
    const ready = google;
    await step(["search"], () => saveSearch(database, ready, started));
    await step(["index"], async () => {
      inspected = await saveIndex(database, ready, started);
    });
  }
  return { inspected, problems };
}

async function main(): Promise<void> {
  const { inspected, problems } = await syncSearchConsole(
    process.env,
    new Date()
  );
  console.log(`Asked Google about ${inspected} pages.`);
  if (problems.length > 0) {
    console.error(`Problems: ${problems.join(", ")}`);
    process.exitCode = 1;
  }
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
