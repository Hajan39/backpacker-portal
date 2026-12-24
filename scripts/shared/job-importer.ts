import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import ws from "ws";
import {
  createGeocoder,
  type Geocoder,
  supabaseGeocodeCache,
} from "./geocode.ts";
import { fetchWithTimeout } from "./http.ts";
import { emptyResult } from "./results.ts";
import type { ScrapedJob, SourceBatch, SourceResult } from "./types.ts";

// Polyfill WebSocket for Node < 22 (required by @supabase/realtime-js)
if (!globalThis.WebSocket) {
  // ws satisfies the WebSocket interface at runtime.
  globalThis.WebSocket = ws as unknown as typeof WebSocket;
}

const HTTP_URL = /^https?:\/\//i;
const UNKNOWN_COMPANY = /^unknown(\s+company)?$/i;
const VALID_FOR_DAYS = 30;
const MISSING_FUNCTION = "PGRST202";
// Column not in the schema (cache): the migration has not been applied yet.
const MISSING_COLUMN = new Set(["PGRST204", "42703"]);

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

export function createSupabaseClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: fetchWithTimeout },
  });
}

let sharedGeocoder: Geocoder | null = null;

/** One geocoder per process, so the lookup cap and rate limit apply per run. */
function defaultGeocoder(supabase: SupabaseClient): Geocoder {
  sharedGeocoder ??= createGeocoder(supabaseGeocodeCache(supabase));
  return sharedGeocoder;
}

export function validUntil(now = new Date()): string {
  const date = new Date(now.getTime() + VALID_FOR_DAYS * 86_400_000);
  return date.toISOString().slice(0, 10);
}

/** The company as the feed gave it; empty rather than a made-up placeholder. */
export function cleanCompany(company: string): string {
  const value = company.trim();
  return UNKNOWN_COMPANY.test(value) ? "" : value.slice(0, 255);
}

export function buildJobRow(job: ScrapedJob, authorId: string) {
  const amount =
    job.salaryAmount && job.salaryAmount > 0 ? job.salaryAmount : null;
  return {
    author_id: authorId,
    title: job.title.trim().slice(0, 255),
    company: cleanCompany(job.company),
    location: job.location.slice(0, 255),
    description: job.description.slice(0, 10_000),
    category: job.category,
    duration: job.duration,
    employment_type: job.employmentType,
    accommodation: job.accommodation,
    // `salary` is NOT NULL; the UI reads `salary_amount`, NULL when unknown.
    salary: amount ?? 0,
    salary_amount: amount,
    salary_currency: amount === null ? null : job.salaryCurrency,
    salary_frequency: amount === null ? null : job.salaryFrequency,
    tags: job.tags,
    apply_url: HTTP_URL.test(job.sourceUrl ?? "") ? job.sourceUrl : null,
  };
}

type Ledger = { job_id: string | null; status: string };

async function findImport(
  supabase: SupabaseClient,
  externalId: string,
  source: string
): Promise<Ledger | null> {
  const { data, error } = await supabase
    .from("imported_jobs")
    .select("job_id, status")
    .eq("external_id", externalId)
    .eq("source", source)
    .maybeSingle();
  // "Could not check" must never read as "does not exist": that duplicates jobs.
  if (error) {
    throw new Error(`lookup failed: ${error.message}`);
  }
  return data as Ledger | null;
}

/** The item is still in the feed, so keep its job alive. */
async function refreshJob(
  supabase: SupabaseClient,
  jobId: string,
  job: ScrapedJob,
  source: string
): Promise<void> {
  const row = buildJobRow(job, "");
  const { error } = await supabase
    .from("jobs")
    .update({
      valid_until: validUntil(),
      salary: row.salary,
      salary_amount: row.salary_amount,
      salary_currency: row.salary_currency,
      salary_frequency: row.salary_frequency,
      ...job.coordinates,
    })
    .eq("id", jobId);
  if (error) {
    throw new Error(`refresh failed: ${error.message}`);
  }
  const seen = await supabase
    .from("imported_jobs")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("external_id", job.externalId)
    .eq("source", source);
  if (seen.error && !MISSING_COLUMN.has(seen.error.code)) {
    throw new Error(`refresh failed: ${seen.error.message}`);
  }
}

function ledgerRow(job: ScrapedJob, source: string) {
  return {
    external_id: job.externalId,
    source,
    title: job.title,
    company: cleanCompany(job.company),
    location: job.location,
    description: job.description,
    raw_data: job,
  };
}

async function recordFailure(
  supabase: SupabaseClient,
  job: ScrapedJob,
  source: string,
  message: string
): Promise<void> {
  const { error } = await supabase.from("imported_jobs").upsert(
    {
      ...ledgerRow(job, source),
      job_id: null,
      status: "failed",
      error_message: message,
    },
    { onConflict: "external_id,source" }
  );
  if (error) {
    console.error("Error recording import:", error.message);
  }
}

/** Used only while the `import_job` SQL function has not been deployed. */
async function createWithoutFunction(
  supabase: SupabaseClient,
  job: ScrapedJob,
  source: string,
  row: ReturnType<typeof buildJobRow> & Record<string, unknown>
): Promise<string> {
  const { data, error } = await supabase
    .from("jobs")
    .insert({ ...row, valid_until: validUntil() })
    .select("id")
    .single();
  if (error) {
    throw new Error(`insert failed: ${error.message}`);
  }
  const jobId = data.id as string;
  const ledger = await supabase.from("imported_jobs").upsert(
    {
      ...ledgerRow(job, source),
      job_id: jobId,
      status: "imported",
      error_message: null,
    },
    { onConflict: "external_id,source" }
  );
  if (ledger.error) {
    // Without the ledger row the next run would create the job again.
    await supabase.from("jobs").delete().eq("id", jobId);
    throw new Error(`ledger write failed: ${ledger.error.message}`);
  }
  return jobId;
}

/** Create the job and its ledger row in one transaction. */
async function createImportedJob(
  supabase: SupabaseClient,
  job: ScrapedJob,
  source: string,
  row: ReturnType<typeof buildJobRow> & Record<string, unknown>
): Promise<string | null> {
  const { data, error } = await supabase.rpc("import_job", {
    p_external_id: job.externalId,
    p_source: source,
    p_job: row,
    p_raw: job,
  });
  if (!error) {
    return data as string | null;
  }
  if (error.code === MISSING_FUNCTION) {
    return createWithoutFunction(supabase, job, source, row);
  }
  throw new Error(`import_job failed: ${error.message}`);
}

type ImportDeps = { supabase?: SupabaseClient; geocoder?: Geocoder };

type Outcome = "imported" | "refreshed" | "skipped";

async function importOne(
  job: ScrapedJob,
  source: string,
  supabase: SupabaseClient,
  geocoder: Geocoder
): Promise<Outcome> {
  const existing = await findImport(supabase, job.externalId, source);
  if (existing?.job_id) {
    await refreshJob(supabase, existing.job_id, job, source);
    return "refreshed";
  }
  // "skipped" marks an import a person removed; do not bring it back.
  if (existing?.status === "skipped") {
    return "skipped";
  }

  const coords = job.coordinates ?? (await geocoder.geocode(job.location));
  const row = {
    ...buildJobRow(job, process.env.IMPORT_AUTHOR_ID ?? ""),
    ...coords,
  };
  try {
    const jobId = await createImportedJob(supabase, job, source, row);
    return jobId ? "imported" : "skipped";
  } catch (error) {
    await recordFailure(
      supabase,
      job,
      source,
      error instanceof Error ? error.message : String(error)
    );
    throw error;
  }
}

export async function importJobs(
  batch: SourceBatch,
  dryRun: boolean,
  deps: ImportDeps = {}
): Promise<SourceResult> {
  const result = emptyResult(batch);

  if (dryRun) {
    for (const job of batch.jobs) {
      result.imported += 1;
      console.log(`  [DRY RUN] Would import: "${job.title}" @ ${job.company}`);
    }
    return result;
  }

  const supabase = deps.supabase ?? createSupabaseClient();
  const geocoder = deps.geocoder ?? defaultGeocoder(supabase);

  for (const job of batch.jobs) {
    if (job.title.trim().length < 3) {
      result.skipped += 1;
      continue;
    }
    try {
      const outcome = await importOne(job, batch.source, supabase, geocoder);
      result[outcome] += 1;
      console.log(`  ${outcome.toUpperCase()}: "${job.title}"`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.failed += 1;
      result.errors.push(`${job.title}: ${message}`);
      console.log(`  ❌ ERROR: "${job.title}": ${message}`);
    }
  }

  return result;
}
