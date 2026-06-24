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
import { createClient } from "@supabase/supabase-js";
import type { ImportResult, ScrapedJob } from "../shared/types.ts";
import { BackpackerBoardScraper } from "./scraper";

// Configuration
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const IMPORT_AUTHOR_ID = process.env.IMPORT_AUTHOR_ID; // UUID of the system/admin user for imports

if (!(SUPABASE_URL && SUPABASE_SERVICE_KEY)) {
  console.error(
    "❌ Missing environment variables: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required"
  );
  process.exit(1);
}

if (!IMPORT_AUTHOR_ID) {
  console.error(
    "❌ Missing IMPORT_AUTHOR_ID - set to the UUID of the admin user who should own imported jobs"
  );
  process.exit(1);
}

// Initialize Supabase client with service role key (bypasses RLS)
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Check if a job with the given external ID already exists
 */
async function jobExists(externalId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("imported_jobs")
    .select("id")
    .eq("external_id", externalId)
    .eq("source", "backpackerboard")
    .single();

  if (error && error.code !== "PGRST116") {
    console.error("Error checking job existence:", error);
  }

  return !!data;
}

/**
 * Create a job entry in the jobs table
 */
async function createJob(scrapedJob: ScrapedJob): Promise<string | null> {
  const jobData = {
    author_id: IMPORT_AUTHOR_ID,
    title: scrapedJob.title.slice(0, 255),
    company: scrapedJob.company.slice(0, 255),
    location: scrapedJob.location.slice(0, 255),
    description: scrapedJob.description.slice(0, 10_000),
    category: scrapedJob.category,
    duration: scrapedJob.duration,
    accommodation: scrapedJob.accommodation,
    salary: scrapedJob.salaryAmount || 0,
    salary_amount: scrapedJob.salaryAmount,
    salary_currency: scrapedJob.salaryCurrency,
    salary_frequency: scrapedJob.salaryFrequency,
    tags: scrapedJob.tags,
  };

  const { data, error } = await supabase
    .from("jobs")
    .insert(jobData)
    .select("id")
    .single();

  if (error) {
    console.error("Error creating job:", error);
    return null;
  }

  return data?.id || null;
}

/**
 * Record an import attempt in the imported_jobs table
 */
async function recordImport(
  scrapedJob: ScrapedJob,
  jobId: string | null,
  status: "imported" | "failed" | "skipped",
  errorMessage: string | null = null
): Promise<void> {
  const { error } = await supabase.from("imported_jobs").upsert(
    {
      external_id: scrapedJob.externalId,
      source: "backpackerboard",
      job_id: jobId,
      title: scrapedJob.title,
      company: scrapedJob.company,
      location: scrapedJob.location,
      description: scrapedJob.description,
      raw_data: scrapedJob,
      status,
      error_message: errorMessage,
    },
    {
      onConflict: "external_id,source",
    }
  );

  if (error) {
    console.error("Error recording import:", error);
  }
}

/**
 * Process a single scraped job
 */
async function processJob(
  job: ScrapedJob,
  dryRun: boolean
): Promise<{ status: "new" | "skipped" | "error"; message: string }> {
  // Check if already imported
  const exists = await jobExists(job.externalId);
  if (exists) {
    return { status: "skipped", message: "Already imported" };
  }

  if (dryRun) {
    console.log(`  [DRY RUN] Would import: "${job.title}" at ${job.company}`);
    return { status: "new", message: "Would be imported (dry run)" };
  }

  // Create the job
  const jobId = await createJob(job);

  if (jobId) {
    await recordImport(job, jobId, "imported");
    return { status: "new", message: `Created job ID: ${jobId}` };
  }
  await recordImport(job, null, "failed", "Failed to create job entry");
  return { status: "error", message: "Failed to create job" };
}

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
    result.totalScraped = jobs.length;

    console.log("\n📥 Processing scraped jobs...\n");

    // Process each job
    for (const job of jobs) {
      const { status, message } = await processJob(job, dryRun);

      switch (status) {
        case "new":
          result.newJobs += 1;
          console.log(`  ✅ NEW: "${job.title}" - ${message}`);
          break;
        case "skipped":
          result.skippedJobs += 1;
          console.log(`  ⏭️  SKIP: "${job.title}" - ${message}`);
          break;
        case "error":
          result.errors.push(`${job.title}: ${message}`);
          console.log(`  ❌ ERROR: "${job.title}" - ${message}`);
          break;
        default:
          break;
      }
    }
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
    result.errors.forEach((err) => {
      console.log(`  - ${err}`);
    });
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
