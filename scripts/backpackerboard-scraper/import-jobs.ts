/**
 * BackpackerBoard Job Import Script
 *
 * This script:
 * 1. Scrapes jobs from BackpackerBoard
 * 2. Checks for duplicates against existing imports
 * 3. Creates new job entries in the database
 * 4. Tracks all imports in the imported_jobs table
 *
 * Usage:
 *   npx ts-node scripts/backpackerboard-scraper/import-jobs.ts [--dry-run] [--max-jobs=N]
 */

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  importJobs as importJobsShared,
  validateEnv,
} from "../shared/job-importer.ts";
import type { ImportResult } from "../shared/types.ts";
import { BackpackerBoardScraper } from "./scraper.ts";

validateEnv();

/**
 * Main import function
 */
async function importJobs(options: {
  maxJobs?: number;
  dryRun?: boolean;
}): Promise<ImportResult> {
  const { maxJobs = 50, dryRun = false } = options;

  console.log("\n🚀 BackpackerBoard Job Import");
  console.log("═══════════════════════════════════════════");
  console.log(
    `Mode: ${dryRun ? "DRY RUN (no changes will be made)" : "LIVE IMPORT"}`
  );
  console.log(`Max jobs: ${maxJobs}`);
  console.log("═══════════════════════════════════════════\n");

  const result: ImportResult = {
    source: "backpackerboard",
    success: true,
    totalScraped: 0,
    newJobs: 0,
    skippedJobs: 0,
    errors: [],
  };

  const scraper = new BackpackerBoardScraper();

  try {
    // Initialize and scrape
    await scraper.init();
    const jobs = await scraper.scrapeAllJobs(maxJobs);

    console.log("\n📥 Processing scraped jobs...\n");

    const importResult = await importJobsShared(
      jobs,
      "backpackerboard",
      dryRun
    );
    result.totalScraped = importResult.totalScraped;
    result.newJobs = importResult.newJobs;
    result.skippedJobs = importResult.skippedJobs;
    result.errors = importResult.errors;
    result.success = importResult.success;
  } catch (error) {
    result.success = false;
    const errorMessage = error instanceof Error ? error.message : String(error);
    result.errors.push(`Fatal error: ${errorMessage}`);
    console.error("\n❌ Fatal error during import:", error);
  } finally {
    await scraper.close();
  }

  // Print summary
  console.log("\n═══════════════════════════════════════════");
  console.log("📊 Import Summary");
  console.log("═══════════════════════════════════════════");
  console.log(`Total scraped:  ${result.totalScraped}`);
  console.log(`New jobs:       ${result.newJobs}`);
  console.log(`Skipped:        ${result.skippedJobs}`);
  console.log(`Errors:         ${result.errors.length}`);
  console.log(`Success:        ${result.success ? "✅" : "❌"}`);

  if (result.errors.length > 0) {
    console.log("\nErrors:");
    for (const err of result.errors) {
      console.log(`  - ${err}`);
    }
  }

  console.log("═══════════════════════════════════════════\n");

  return result;
}

// CLI argument parsing
function parseArgs(): { maxJobs: number; dryRun: boolean } {
  const args = process.argv.slice(2);
  let maxJobs = 50;
  let dryRun = false;

  for (const arg of args) {
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg.startsWith("--max-jobs=")) {
      maxJobs = Number.parseInt(arg.split("=")[1], 10) || 50;
    } else if (arg === "--help" || arg === "-h") {
      console.log(`
BackpackerBoard Job Import Script

Usage:
  npx ts-node scripts/backpackerboard-scraper/import-jobs.ts [options]

Options:
  --dry-run       Run without making any database changes
  --max-jobs=N    Maximum number of jobs to scrape (default: 50)
  --help, -h      Show this help message

Environment Variables Required:
  SUPABASE_URL                 Supabase project URL
  SUPABASE_SERVICE_ROLE_KEY    Supabase service role key (for RLS bypass)
  IMPORT_AUTHOR_ID             UUID of the user to assign as job author

Examples:
  # Dry run to see what would be imported
  npx ts-node scripts/backpackerboard-scraper/import-jobs.ts --dry-run --max-jobs=10

  # Import up to 20 jobs
  npx ts-node scripts/backpackerboard-scraper/import-jobs.ts --max-jobs=20
`);
      process.exit(0);
    }
  }

  return { maxJobs, dryRun };
}

// Main execution - ES module compatible check
const __filename = fileURLToPath(import.meta.url);
const isMainModule = process.argv[1] && resolve(process.argv[1]) === __filename;

if (isMainModule) {
  const { maxJobs, dryRun } = parseArgs();

  importJobs({ maxJobs, dryRun })
    .then((result) => {
      process.exit(result.success ? 0 : 1);
    })
    .catch((error) => {
      console.error("Unhandled error:", error);
      process.exit(1);
    });
}

export { importJobs };
