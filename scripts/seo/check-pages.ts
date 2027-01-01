/**
 * Opens every page of our sitemap once a week, as a search engine would, and
 * stores what it found (docs/seo.md). `--dry-run` only counts, `--most=50` takes
 * as many pages of each section. The log is public: it says numbers and nothing
 * about single pages.
 */
import { pathToFileURL } from "node:url";
import {
  BOT_USER_AGENT,
  type FetchDeps,
  fetchWithRetry,
} from "../shared/http.ts";
import { type PageFacts, readPage, type Section } from "./page-facts.ts";
import { closedByRobots, type Finding, findingsIn } from "./page-rules.ts";

const SITE = "https://www.backpackerportal.com";
const SECTIONS: Section[] = ["static", "landing", "jobs"];
const AT_ONCE = 3;
/** More than this unreachable is an outage or a block, and not about single pages. */
const MOST_UNREACHABLE = 0.1;
const LOCATION = /<loc>\s*([^<\s]+)\s*<\/loc>/g;

/** A problem with a short name, the only part of it that is stored or printed. */
export class SeoProblem extends Error {}

type Task = { path: string; section: Section };

async function get(url: string, deps: FetchDeps): Promise<Response | null> {
  const init = {
    headers: { "User-Agent": BOT_USER_AGENT },
    redirect: "manual" as const,
  };
  try {
    return await fetchWithRetry(url, init, deps);
  } catch {
    // Once more: a lost connection says nothing about the page.
    return fetchWithRetry(url, init, deps).catch(() => null);
  }
}

async function pagesIn(section: Section, deps: FetchDeps): Promise<Task[]> {
  const response = await get(`${SITE}/sitemap-${section}.xml`, deps);
  const xml = response?.ok ? await response.text() : "";
  const tasks = [...xml.matchAll(LOCATION)].map(([, address]) => {
    const { origin, pathname } = new URL(address);
    if (origin !== SITE) {
      throw new SeoProblem("sitemap_foreign");
    }
    return { path: pathname, section };
  });
  if (tasks.length === 0) {
    throw new SeoProblem(`sitemap_${section}`);
  }
  return tasks;
}

/** Pages that could not be reached at all are left out, and counted. */
async function readAll(tasks: Task[], deps: FetchDeps): Promise<PageFacts[]> {
  const pages: PageFacts[] = [];
  const queue = tasks.values();
  const work = async () => {
    for (const task of queue) {
      const response = await get(SITE + task.path, deps);
      // 429 and 5xx were already tried twice.
      if (response && response.status !== 429 && response.status < 500) {
        pages.push(
          readPage(
            { ...task, status: response.status },
            response.status === 200 ? await response.text() : "",
            response.headers.get("x-robots-tag") ?? ""
          )
        );
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  if (tasks.length - pages.length > tasks.length * MOST_UNREACHABLE) {
    throw new SeoProblem("site_unreachable");
  }
  return pages;
}

export async function checkPages(
  options: { most?: number } = {},
  deps: FetchDeps = {}
): Promise<{ pages: PageFacts[]; findings: Finding[] }> {
  const tasks: Task[] = [];
  for (const section of SECTIONS) {
    tasks.push(...(await pagesIn(section, deps)).slice(0, options.most));
  }
  const pages = await readAll(tasks, deps);
  const robots = await get(`${SITE}/robots.txt`, deps);
  if (!robots?.ok) {
    throw new SeoProblem("robots_unreachable");
  }
  return {
    pages,
    findings: [
      ...closedByRobots(await robots.text(), pages),
      ...findingsIn(pages, SITE),
    ],
  };
}

export const totalsOf = (pages: PageFacts[]): Record<string, number> =>
  Object.fromEntries(
    SECTIONS.map((name) => [
      name,
      pages.filter(({ section }) => section === name).length,
    ])
  );

type Database = { url: string; key: string };

async function write(
  { url, key }: Database,
  path: string,
  body: unknown,
  deps: FetchDeps
): Promise<void> {
  const response = await fetchWithRetry(
    `${url}/rest/v1/${path}`,
    {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(body),
    },
    deps
  );
  if (!response.ok) {
    throw new SeoProblem(`database_${response.status}`);
  }
}

/** The run with all it found, or its problem, so that the page can say it. */
export async function runCheck(
  database: Database,
  started: Date,
  deps: FetchDeps = {}
): Promise<{ totals: Record<string, number>; findings: Finding[] }> {
  try {
    const { pages, findings } = await checkPages({}, deps);
    const totals = totalsOf(pages);
    await write(
      database,
      "rpc/save_seo_pages",
      {
        p_started: started.toISOString(),
        p_totals: totals,
        p_pages: pages,
        p_findings: findings,
      },
      deps
    );
    return { totals, findings };
  } catch (error) {
    const problem = error instanceof SeoProblem ? error.message : "unexpected";
    // The reason of the run matters more than a second failure of the database.
    await write(
      database,
      "seo_runs",
      { source: "pages", started_at: started.toISOString(), problem },
      deps
    ).catch(() => undefined);
    throw new SeoProblem(problem);
  }
}

function report(totals: Record<string, number>, findings: Finding[]): void {
  console.log("Pages:", JSON.stringify(totals));
  for (const { priority, rule, section, pages, total } of findings) {
    console.log(`P${priority} ${rule} (${section}): ${pages} of ${total}`);
  }
}

async function main(): Promise<void> {
  const most = process.argv.find((one) => one.startsWith("--most="))?.slice(7);
  if (process.argv.includes("--dry-run")) {
    const { pages, findings } = await checkPages({
      most: most ? +most : undefined,
    });
    report(totalsOf(pages), findings);
    return;
  }
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!(url && key)) {
    throw new SeoProblem("settings_missing");
  }
  const { totals, findings } = await runCheck({ url, key }, new Date());
  report(totals, findings);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error: unknown) => {
    console.error(error instanceof SeoProblem ? error.message : "unexpected");
    process.exitCode = 1;
  });
}
