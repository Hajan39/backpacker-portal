import type { ImportResult } from "../shared/types.ts";
import { fetchAdzunaJobs } from "./api/adzuna.ts";
import { fetchRemoteOKJobs } from "./api/remoteok.ts";
import { importJobs, validateEnv } from "./importer.ts";
import { GenericJobScraper } from "./scraper.ts";
import { SITES } from "./sites.ts";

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

async function runSite(
  siteSource: string,
  maxJobs: number,
  dryRun: boolean
): Promise<ImportResult> {
  const config = SITES.find((s) => s.source === siteSource);
  if (!config) {
    return {
      source: siteSource,
      success: false,
      totalScraped: 0,
      newJobs: 0,
      skippedJobs: 0,
      errors: [`Unknown site: ${siteSource}`],
    };
  }

  console.log(`\n${"═".repeat(50)}`);
  console.log(`🌍 ${config.name}`);
  console.log(`${"═".repeat(50)}`);

  const scraper = new GenericJobScraper(config);
  let scrapedJobs: Awaited<ReturnType<typeof scraper.scrapeAll>> = [];

  try {
    await scraper.init();
    scrapedJobs = await scraper.scrapeAll(maxJobs);
  } finally {
    await scraper.close();
  }

  if (scrapedJobs.length === 0) {
    console.log(`⚠️  No jobs scraped from ${config.name}`);
    return {
      source: config.source,
      success: true,
      totalScraped: 0,
      newJobs: 0,
      skippedJobs: 0,
      errors: [],
    };
  }

  console.log(
    `\n📥 Importing ${scrapedJobs.length} jobs from ${config.name}...\n`
  );
  return importJobs(scrapedJobs, config.source, dryRun);
}

async function main() {
  const { maxJobs, dryRun, sites } = parseArgs();

  const API_SOURCES = new Set(["adzuna", "remoteok"]);
  const sitesToRun =
    sites.length > 0 ? SITES.filter((s) => sites.includes(s.source)) : SITES;
  const hasApiSite = sites.some((s) => API_SOURCES.has(s));

  if (sitesToRun.length === 0 && !hasApiSite) {
    console.error(
      `❌ No matching sites. Available: ${SITES.map((s) => s.source).join(", ")}, adzuna, remoteok`
    );
    process.exit(1);
  }

  if (!dryRun) {
    validateEnv();
  }

  const allSiteNames = [
    ...sitesToRun.map((s) => s.name),
    ...(hasApiSite ? [...sites].filter((s) => API_SOURCES.has(s)) : []),
  ];
  console.log("\n🚀 Multi-site Job Import");
  console.log(`Mode:     ${dryRun ? "DRY RUN" : "LIVE"}`);
  console.log(`Sites:    ${allSiteNames.join(", ")}`);
  console.log(`Max/site: ${maxJobs}`);

  const results: ImportResult[] = [];

  for (const site of sitesToRun) {
    const result = await runSite(site.source, maxJobs, dryRun);
    results.push(result);
  }

  // API sources (no browser needed)
  const skipSites = sites.length > 0;
  if (!skipSites || sites.includes("adzuna")) {
    console.log(`\n${"═".repeat(50)}`);
    console.log("🌐 Adzuna API");
    console.log("═".repeat(50));
    const adzunaJobs = await fetchAdzunaJobs(maxJobs);
    results.push(await importJobs(adzunaJobs, "adzuna", dryRun));
  }

  if (!skipSites || sites.includes("remoteok")) {
    console.log(`\n${"═".repeat(50)}`);
    console.log("💻 RemoteOK API");
    console.log("═".repeat(50));
    const remoteOKJobs = await fetchRemoteOKJobs();
    results.push(await importJobs(remoteOKJobs, "remoteok", dryRun));
  }

  // Summary
  console.log(`\n${"═".repeat(50)}`);
  console.log("📊 Summary");
  console.log("═".repeat(50));

  let totalNew = 0;
  let totalSkipped = 0;
  let totalErrors = 0;
  let overallSuccess = true;

  for (const r of results) {
    console.log(
      `  ${r.success ? "✅" : "❌"} ${r.source}: scraped=${r.totalScraped} new=${r.newJobs} skipped=${r.skippedJobs} errors=${r.errors.length}`
    );
    totalNew += r.newJobs;
    totalSkipped += r.skippedJobs;
    totalErrors += r.errors.length;
    if (!r.success) {
      overallSuccess = false;
    }
  }

  console.log(`\n  Total new jobs: ${totalNew}`);
  console.log(`  Total skipped:  ${totalSkipped}`);
  console.log(`  Total errors:   ${totalErrors}`);
  console.log("═".repeat(50));

  process.exit(overallSuccess ? 0 : 1);
}

main().catch((err) => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
