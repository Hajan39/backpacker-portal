/**
 * BackpackerBoard Job Scraper Types
 *
 * Shared types (ScrapedJob, ImportResult, CATEGORY_MAPPING, DURATION_MAPPING)
 * live in ../shared/types.ts — import from there directly.
 */

import type { ScrapedJob } from "../shared/types.ts";

// ImportedJobRecord is specific to the backpackerboard importer
export type ImportedJobRecord = {
  id: string;
  external_id: string;
  source: string;
  job_id: string | null;
  title: string;
  raw_data: ScrapedJob;
  imported_at: string;
  status: "pending" | "imported" | "failed" | "skipped";
  error_message: string | null;
};
