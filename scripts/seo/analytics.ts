/**
 * Brings from Google Analytics what people from search engines do on our site, once a
 * week (docs/seo.md): on which page they came, whether they signed up or answered
 * somebody. Sums only, and only of people who agreed to analytics. The log is public:
 * it holds no address and no number of visits.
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
import { windowsFrom } from "./windows.ts";

const ADMIN = "https://analyticsadmin.googleapis.com/v1beta/accountSummaries";
const DATA = "https://analyticsdata.googleapis.com/v1beta";
const SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
const MOST_ROWS = 100_000;
/** From docs/analytics-setup.md. */
const SIGN_UP = "sign_up";
const ANSWERS = [
  "job_apply_click",
  "seller_contacted",
  "offer_made",
  "rental_requested",
];

type Google = { token: string; property: string; deps: FetchDeps };
type Row = {
  dimensionValues?: { value: string }[];
  metricValues: { value: string }[];
};
type Sums = { visits: number; sign_ups: number; answers: number };
type Day = Sums & { path: string; day: string };
const nothing = (): Sums => ({ visits: 0, sign_ups: 0, answers: 0 });

/** The account is let into one property, so that is ours. */
async function findProperty(token: string, deps: FetchDeps): Promise<string> {
  const { accountSummaries = [] } = await askGoogle<{
    accountSummaries?: { propertySummaries?: { property: string }[] }[];
  }>(ADMIN, { token }, "analytics", deps);
  const found = accountSummaries.flatMap(
    ({ propertySummaries = [] }) => propertySummaries
  );
  if (found.length !== 1) {
    throw new SeoProblem(
      found.length === 0
        ? "analytics_property_missing"
        : "analytics_property_unclear"
    );
  }
  return found[0].property;
}

const is = (fieldName: string, values: string[]) => ({
  filter: { fieldName, inListFilter: { values } },
});
const ORGANIC = is("sessionDefaultChannelGroup", ["Organic Search"]);

async function report(
  { token, property, deps }: Google,
  days: { from: string; to: string },
  ask: { dimensions: string[]; metric: string; only?: object }
): Promise<Row[]> {
  const found: Row[] = [];
  while (true) {
    const { rows = [] } = await askGoogle<{ rows?: Row[] }>(
      `${DATA}/${property}:runReport`,
      {
        token,
        body: {
          dateRanges: [{ startDate: days.from, endDate: days.to }],
          dimensions: ask.dimensions.map((name) => ({ name })),
          metrics: [{ name: ask.metric }],
          dimensionFilter: ask.only,
          limit: MOST_ROWS,
          offset: found.length,
        },
      },
      "analytics",
      deps
    );
    found.push(...rows);
    if (rows.length < MOST_ROWS) {
      return found;
    }
  }
}

/** Google writes a day without dashes, and "(not set)" where it knows no page. */
function daysOf(visits: Row[], events: Row[]): Day[] {
  const days = new Map<string, Day>();
  const add = (row: Row, field: keyof Sums) => {
    const [date, path] = (row.dimensionValues ?? []).map(({ value }) => value);
    if (!path?.startsWith("/")) {
      return;
    }
    const key = `${date} ${path.slice(0, 500)}`;
    const known = days.get(key) ?? {
      path: path.slice(0, 500),
      day: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}`,
      ...nothing(),
    };
    known[field] += Number(row.metricValues[0].value);
    days.set(key, known);
  };
  for (const row of visits) {
    add(row, "visits");
  }
  for (const row of events) {
    add(
      row,
      row.dimensionValues?.[2]?.value === SIGN_UP ? "sign_ups" : "answers"
    );
  }
  return [...days.values()];
}

const sumOf = (days: Day[], from: string, to: string): Sums =>
  days
    .filter(({ day }) => day >= from && day <= to)
    .reduce(
      (sum, one) => ({
        visits: sum.visits + one.visits,
        sign_ups: sum.sign_ups + one.sign_ups,
        answers: sum.answers + one.answers,
      }),
      nothing()
    );

export async function syncAnalytics(
  env: NodeJS.ProcessEnv,
  started: Date,
  deps: FetchDeps = {}
): Promise<void> {
  const database = databaseFrom(env);
  try {
    const { GOOGLE_ANALYTICS_PROVIDER: provider } = env;
    const { GOOGLE_ANALYTICS_ACCOUNT: account } = env;
    if (!(provider && account)) {
      throw new SeoProblem("settings_missing");
    }
    const token = await googleToken(
      { provider, account, scope: SCOPE },
      env,
      deps
    );
    const google = { token, property: await findProperty(token, deps), deps };
    const window = windowsFrom(started);
    // No visit at all, from anywhere, means that the measuring is broken.
    const all = await report(google, window, {
      dimensions: [],
      metric: "sessions",
    });
    if (!Number(all[0]?.metricValues[0].value)) {
      throw new SeoProblem("analytics_empty");
    }
    const days = daysOf(
      await report(google, window, {
        dimensions: ["date", "landingPage"],
        metric: "sessions",
        only: ORGANIC,
      }),
      await report(google, window, {
        dimensions: ["date", "landingPage", "eventName"],
        metric: "eventCount",
        only: {
          andGroup: {
            expressions: [ORGANIC, is("eventName", [SIGN_UP, ...ANSWERS])],
          },
        },
      })
    );
    await callDatabase(
      database,
      "rpc/save_seo_visits",
      {
        p_started: started.toISOString(),
        p_from: window.from,
        p_to: window.to,
        p_totals: {
          from: window.nowFrom,
          to: window.to,
          now: sumOf(days, window.nowFrom, window.to),
          before: sumOf(days, window.beforeFrom, window.beforeTo),
        },
        p_days: days,
      },
      deps
    );
    await callDatabase(
      database,
      "rpc/find_seo_chances",
      { p_source: "analytics", p_started: started.toISOString() },
      deps
    );
  } catch (error) {
    const problem = codeOf(error);
    await noteProblem(database, "analytics", started, problem, deps);
    throw new SeoProblem(problem);
  }
}

async function main(): Promise<void> {
  await syncAnalytics(process.env, new Date());
  console.log("Visits are stored.");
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
