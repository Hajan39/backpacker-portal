import { createClient } from "@supabase/supabase-js";
import ws from "ws";
import type { ImportResult, ScrapedJob } from "./types.ts";

// Polyfill WebSocket for Node < 22 (required by @supabase/realtime-js)
if (!globalThis.WebSocket) {
  // @ts-expect-error — ws satisfies the WebSocket interface at runtime
  globalThis.WebSocket = ws;
}

export function validateEnv(): void {
  const missing: string[] = [];
  if (!(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)) {
    missing.push("SUPABASE_URL");
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!process.env.IMPORT_AUTHOR_ID) {
    missing.push("IMPORT_AUTHOR_ID");
  }
  if (missing.length > 0) {
    console.error(`❌ Missing env vars: ${missing.join(", ")}`);
    process.exit(1);
  }
}

export function createSupabaseClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function jobExists(
  supabase: ReturnType<typeof createSupabaseClient>,
  externalId: string,
  source: string
): Promise<boolean> {
  const { data, error } = await supabase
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

const HTTP_URL = /^https?:\/\//i;

export async function createJob(
  supabase: ReturnType<typeof createSupabaseClient>,
  job: ScrapedJob,
  authorId: string
): Promise<string | null> {
  const { data, error } = await supabase
    .from("jobs")
    .insert({
      author_id: authorId,
      title: job.title.slice(0, 255),
      company: job.company.slice(0, 255),
      location: job.location.slice(0, 255),
      description: job.description.slice(0, 10_000),
      category: job.category,
      duration: job.duration,
      employment_type: job.employmentType,
      accommodation: job.accommodation,
      salary: job.salaryAmount ?? 0,
      salary_amount: job.salaryAmount,
      salary_currency: job.salaryCurrency,
      salary_frequency: job.salaryFrequency,
      tags: job.tags,
      apply_url: HTTP_URL.test(job.sourceUrl ?? "") ? job.sourceUrl : null,
    })
    .select("id")
    .single();
  if (error) {
    console.error("Error inserting job:", error);
    return null;
  }
  return data?.id ?? null;
}

export async function recordImport(
  supabase: ReturnType<typeof createSupabaseClient>,
  job: ScrapedJob,
  source: string,
  jobId: string | null,
  status: "imported" | "failed" | "skipped",
  errorMessage: string | null = null
): Promise<void> {
  const { error } = await supabase.from("imported_jobs").upsert(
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
  const supabase = createSupabaseClient();
  const authorId = process.env.IMPORT_AUTHOR_ID ?? "";

  const result: ImportResult = {
    source,
    success: true,
    totalScraped: jobs.length,
    newJobs: 0,
    skippedJobs: 0,
    errors: [],
  };

  for (const job of jobs) {
    const exists = await jobExists(supabase, job.externalId, source);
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

    const jobId = await createJob(supabase, job, authorId);
    if (jobId) {
      await recordImport(supabase, job, source, jobId, "imported");
      result.newJobs += 1;
      console.log(`  ✅ NEW: "${job.title}" → ${jobId}`);
    } else {
      await recordImport(
        supabase,
        job,
        source,
        null,
        "failed",
        "Insert failed"
      );
      result.errors.push(`${job.title}: insert failed`);
      console.log(`  ❌ ERROR: "${job.title}"`);
    }
  }

  return result;
}
