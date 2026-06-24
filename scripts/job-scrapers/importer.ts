import { createClient } from "@supabase/supabase-js";
import ws from "ws";
import type { ImportResult, ScrapedJob } from "../shared/types.ts";

// Polyfill WebSocket for Node < 22 (required by @supabase/realtime-js)
if (!globalThis.WebSocket) {
  // @ts-expect-error — ws satisfies the WebSocket interface at runtime
  globalThis.WebSocket = ws;
}

const SUPABASE_URL = process.env.SUPABASE_URL ?? "";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const IMPORT_AUTHOR_ID = process.env.IMPORT_AUTHOR_ID ?? "";

export function validateEnv(): void {
  const missing: string[] = [];
  if (!SUPABASE_URL) {
    missing.push("SUPABASE_URL");
  }
  if (!SUPABASE_SERVICE_KEY) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!IMPORT_AUTHOR_ID) {
    missing.push("IMPORT_AUTHOR_ID");
  }
  if (missing.length > 0) {
    console.error(`❌ Missing env vars: ${missing.join(", ")}`);
    process.exit(1);
  }
}

function getClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function jobExists(externalId: string, source: string): Promise<boolean> {
  const db = getClient();
  const { data, error } = await db
    .from("imported_jobs")
    .select("id")
    .eq("external_id", externalId)
    .eq("source", source)
    .single();
  if (error && error.code !== "PGRST116") {
    console.error("Error checking existence:", error);
  }
  return !!data;
}

async function createJob(job: ScrapedJob): Promise<string | null> {
  const db = getClient();
  const { data, error } = await db
    .from("jobs")
    .insert({
      author_id: IMPORT_AUTHOR_ID,
      title: job.title.slice(0, 255),
      company: job.company.slice(0, 255),
      location: job.location.slice(0, 255),
      description: job.description.slice(0, 10_000),
      category: job.category,
      duration: job.duration,
      accommodation: job.accommodation,
      salary: Number.isFinite(job.salaryAmount)
        ? (job.salaryAmount as number)
        : 0,
      salary_amount: job.salaryAmount,
      salary_currency: job.salaryCurrency,
      salary_frequency: job.salaryFrequency,
      tags: job.tags,
    })
    .select("id")
    .single();
  if (error) {
    console.error("Error inserting job:", error);
    return null;
  }
  return data?.id ?? null;
}

async function recordImport(
  job: ScrapedJob,
  source: string,
  jobId: string | null,
  status: "imported" | "failed" | "skipped",
  errorMessage: string | null = null
): Promise<void> {
  const db = getClient();
  const { error } = await db.from("imported_jobs").upsert(
    {
      external_id: job.externalId,
      source,
      job_id: jobId,
      title: job.title,
      company: job.company,
      location: job.location,
      description: job.description,
      raw_data: job,
      status,
      error_message: errorMessage,
    },
    { onConflict: "external_id,source" }
  );
  if (error) {
    console.error("Error recording import:", error);
  }
}

export async function importJobs(
  jobs: ScrapedJob[],
  source: string,
  dryRun: boolean
): Promise<ImportResult> {
  const result: ImportResult = {
    source,
    success: true,
    totalScraped: jobs.length,
    newJobs: 0,
    skippedJobs: 0,
    errors: [],
  };

  for (const job of jobs) {
    const exists = await jobExists(job.externalId, source);
    if (exists) {
      result.skippedJobs += 1;
      console.log(`  ⏭️  SKIP: "${job.title}"`);
      continue;
    }

    if (dryRun) {
      result.newJobs += 1;
      console.log(`  [DRY RUN] Would import: "${job.title}" @ ${job.company}`);
      continue;
    }

    const jobId = await createJob(job);
    if (jobId) {
      await recordImport(job, source, jobId, "imported");
      result.newJobs += 1;
      console.log(`  ✅ NEW: "${job.title}" → ${jobId}`);
    } else {
      await recordImport(job, source, null, "failed", "Insert failed");
      result.errors.push(`${job.title}: insert failed`);
      console.log(`  ❌ ERROR: "${job.title}"`);
    }
  }

  return result;
}
