/**
 * Service for managing imported jobs from external sources
 *
 * Note: This service uses explicit types because the imported_jobs table
 * may not be in the generated database types yet. After running the migration
 * and regenerating types, this can be updated to use Tables<"imported_jobs">.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/settings/supabase";
import { cleanSearchTerm } from "@/utils/postgrest";

const HTTP_URL = /^https?:\/\//i;

// The app's own client, so requests carry the admin's session. Only the types
// differ: the table is not in the generated ones.
const supabaseUntyped = supabase as unknown as SupabaseClient;

export type ImportedJob = {
  id: string;
  external_id: string;
  source: string;
  job_id: string | null;
  title: string;
  company: string | null;
  location: string | null;
  description: string | null;
  raw_data: Record<string, unknown>;
  imported_at: string;
  status: "pending" | "imported" | "failed" | "skipped";
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export type ImportedJobsFilters = {
  status?: ImportedJob["status"];
  source?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export type ImportStats = {
  total: number;
  pending: number;
  imported: number;
  failed: number;
  skipped: number;
};

/**
 * Get all imported jobs with optional filters
 */
export async function getImportedJobs(
  filters?: ImportedJobsFilters
): Promise<ImportedJob[]> {
  let query = supabaseUntyped
    .from("imported_jobs")
    .select("*")
    .order("imported_at", { ascending: false });

  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  if (filters?.source) {
    query = query.eq("source", filters.source);
  }

  const search = cleanSearchTerm(filters?.search ?? "");
  if (search) {
    query = query.or(
      `title.ilike.%${search}%,company.ilike.%${search}%,location.ilike.%${search}%`
    );
  }

  if (filters?.limit) {
    const offset = filters.offset || 0;
    query = query.range(offset, offset + filters.limit - 1);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching imported jobs:", error);
    throw new Error(`Failed to fetch imported jobs: ${error.message}`);
  }

  return (data as ImportedJob[]) || [];
}

/**
 * Get a single imported job by ID
 */
export async function getImportedJobById(
  id: string
): Promise<ImportedJob | null> {
  const { data, error } = await supabaseUntyped
    .from("imported_jobs")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch imported job: ${error.message}`);
  }

  return data as ImportedJob;
}

/** Counted by the database: rows themselves come a thousand at most. */
export async function getImportStats(): Promise<ImportStats> {
  const count = async (status?: ImportedJob["status"]) => {
    const all = supabaseUntyped
      .from("imported_jobs")
      .select("id", { count: "exact", head: true });
    const { count: rows, error } = await (status
      ? all.eq("status", status)
      : all);
    if (error) {
      throw new Error(`Failed to fetch import stats: ${error.message}`);
    }
    return rows ?? 0;
  };
  const [total, pending, imported, failed, skipped] = await Promise.all([
    count(),
    count("pending"),
    count("imported"),
    count("failed"),
    count("skipped"),
  ]);
  return { total, pending, imported, failed, skipped };
}

/**
 * Update imported job status
 */
export async function updateImportedJobStatus(
  id: string,
  status: ImportedJob["status"],
  errorMessage?: string | null
): Promise<ImportedJob> {
  const { data, error } = await supabaseUntyped
    .from("imported_jobs")
    .update({
      status,
      error_message: errorMessage ?? null,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update imported job: ${error.message}`);
  }

  return data as ImportedJob;
}

/**
 * Delete an imported job record
 */
export async function deleteImportedJob(id: string): Promise<void> {
  const { error } = await supabaseUntyped
    .from("imported_jobs")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`Failed to delete imported job: ${error.message}`);
  }
}

/**
 * Re-import a failed or skipped job
 * This creates a new job entry from the stored raw_data
 */
export async function reimportJob(
  id: string,
  authorId: string
): Promise<{ success: boolean; jobId?: string; error?: string }> {
  // Get the imported job record
  const importedJob = await getImportedJobById(id);
  if (!importedJob) {
    return { success: false, error: "Imported job not found" };
  }

  if (importedJob.status === "imported" && importedJob.job_id) {
    return { success: false, error: "Job has already been imported" };
  }

  try {
    const rawData = importedJob.raw_data as {
      title?: string;
      company?: string;
      location?: string;
      description?: string;
      category?: string;
      duration?: string;
      employmentType?: string;
      accommodation?: boolean;
      salaryAmount?: number;
      salaryCurrency?: string;
      salaryFrequency?: string;
      tags?: string[];
      sourceUrl?: string;
    };

    // Normalize legacy values that predate the employment_type column:
    // FULL_TIME/PART_TIME used to be stored in duration, and "OTHER" was the
    // old (now invalid) category fallback.
    const legacyEmploymentTypes = ["FULL_TIME", "PART_TIME"];
    const category =
      rawData.category && rawData.category !== "OTHER"
        ? rawData.category
        : "other";
    const duration =
      rawData.duration && !legacyEmploymentTypes.includes(rawData.duration)
        ? rawData.duration
        : "permanent";
    const employmentType =
      rawData.employmentType ??
      (legacyEmploymentTypes.includes(rawData.duration ?? "")
        ? rawData.duration
        : null);

    // Create the job
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .insert({
        author_id: authorId,
        title: rawData.title || importedJob.title,
        company: rawData.company || importedJob.company || "Unknown",
        location: rawData.location || importedJob.location || "Unknown",
        description:
          rawData.description ||
          importedJob.description ||
          `Imported from ${importedJob.source}`,
        category,
        duration,
        employment_type: employmentType,
        accommodation: rawData.accommodation,
        salary: rawData.salaryAmount || 0,
        salary_amount: rawData.salaryAmount || null,
        salary_currency: rawData.salaryCurrency || null,
        salary_frequency: rawData.salaryFrequency || null,
        tags: rawData.tags || [],
        apply_url: HTTP_URL.test(rawData.sourceUrl ?? "")
          ? rawData.sourceUrl
          : null,
      })
      .select("id")
      .single();

    if (jobError) {
      await updateImportedJobStatus(id, "failed", jobError.message);
      return { success: false, error: jobError.message };
    }

    // Update the imported job record
    await supabaseUntyped
      .from("imported_jobs")
      .update({
        status: "imported",
        job_id: job.id,
        error_message: null,
      })
      .eq("id", id);

    return { success: true, jobId: job.id };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    await updateImportedJobStatus(id, "failed", errorMessage);
    return { success: false, error: errorMessage };
  }
}
