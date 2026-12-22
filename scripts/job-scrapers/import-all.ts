import { importJobs, validateEnv } from "../shared/job-importer.ts";
import { reportResults } from "../shared/results.ts";
import { fetchAdzunaJobs } from "./api/adzuna.ts";
import { fetchRemoteOKJobs } from "./api/remoteok.ts";
import { GenericJobScraper } from "./scraper.ts";
import { SITES } from "./sites.ts";
import type { SourceBatch, SourceResult } from "./types.ts";

function parseArgs(): { maxJobs: number; dryRun: boolean; sites: string[] } {
  const args = process.argv.slice(2);
  let maxJobs = 50;
  let dryRun = false;
  let sites: string[] = [];

  for (const arg of args) {
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg.startsWith("--max-jobs=")) {
      maxJobs = Number.parseInt(arg.split("=")[1], 10) || 50;
    } else if (arg.startsWith("--sites=")) {
      sites = arg
        .split("=")[1]
        .split(",")
        .map((s) => s.trim().toLowerCase());
    } else if (arg === "--help" || arg === "-h") {
      console.log(`
Multi-site Job Import Script

Usage:
  npx tsx import-all.ts [options]

Options:
  --dry-run           Show what would be imported, no DB changes
  --max-jobs=N        Max jobs per site (default: 50)
  --sites=a,b         Comma-separated list of site sources to run
                      Available: ${SITES.map((s) => s.source).join(", ")}
  --help, -h          Show this help

Environment Variables:
  SUPABASE_URL                 Supabase project URL
  SUPABASE_SERVICE_ROLE_KEY    Service role key (bypasses RLS)
  IMPORT_AUTHOR_ID             UUID of the admin user owning imported jobs
`);
      process.exit(0);
    }
  }

  return { maxJobs, dryRun, sites };
}

async function scrapeSite(
  config: (typeof SITES)[number],
  maxJobs: number
): Promise<SourceBatch> {
  const scraper = new GenericJobScraper(config);
  try {
    await scraper.init();
    return await scraper.scrapeAll(maxJobs);
  } finally {
    await scraper.close();
  }
}

/** One source failing must not stop the others. */
async function runSource(
  source: string,
  name: string,
  fetchBatch: () => Promise<SourceBatch>,
  dryRun: boolean
): Promise<SourceResult> {
  console.log(`\n${"═".repeat(50)}\n${name}\n${"═".repeat(50)}`);
  try {
    return await importJobs(await fetchBatch(), dryRun);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`❌ ${name}: ${message}`);
    return {
      source,
      fetched: 0,
      imported: 0,
      refreshed: 0,
      skipped: 0,
      failed: 0,
      errors: [message],
    };
  }
}

async function main() {
  const { maxJobs, dryRun, sites } = parseArgs();

  const API_SOURCES = ["adzuna", "remoteok"];

  const sitesToRun =
    sites.length > 0 ? SITES.filter((s) => sites.includes(s.source)) : SITES;

  if (sitesToRun.length === 0 && !sites.some((s) => API_SOURCES.includes(s))) {
    console.error(
      `❌ No matching sites. Available: ${[...SITES.map((s) => s.source), ...API_SOURCES].join(", ")}`
    );
    process.exit(1);
  }

  if (!dryRun) {
    validateEnv();
  }

  console.log("\n🚀 Multi-site Job Import");
  console.log(`Mode:     ${dryRun ? "DRY RUN" : "LIVE"}`);
  console.log(`Sites:    ${sitesToRun.map((s) => s.name).join(", ")}`);
  console.log(`Max/site: ${maxJobs}`);

  const results: SourceResult[] = [];

  for (const site of sitesToRun) {
    results.push(
      await runSource(
        site.source,
        site.name,
        () => scrapeSite(site, maxJobs),
        dryRun
      )
    );
  }

  // API sources (no browser needed)
  const skipSites = sites.length > 0;
  if (!skipSites || sites.includes("adzuna")) {
    results.push(
      await runSource(
        "adzuna",
        "Adzuna API",
        () => fetchAdzunaJobs(maxJobs),
        dryRun
      )
    );
  }

  if (!skipSites || sites.includes("remoteok")) {
    results.push(
      await runSource(
        "remoteok",
        "RemoteOK API",
        () => fetchRemoteOKJobs(),
        dryRun
      )
    );
  }

  process.exit(reportResults(results));
}

main().catch((err) => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
