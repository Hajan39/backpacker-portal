/**
 * BackpackerBoard Job Scraper Types
 *
 * Re-exports shared types and defines scraper-specific types.
 */

// biome-ignore lint/performance/noBarrelFile: re-exports shared types for backwards compatibility; scraper.ts imports from here
export {
  CATEGORY_MAPPING,
  DURATION_MAPPING,
  type ScrapedJob,
  type SourceBatch,
  type SourceResult,
} from "../shared/types.ts";

export type ImportedJobRecord = {
  id: string;
  external_id: string;
  source: string;
  job_id: string | null;
  title: string;
  raw_data: import("../shared/types.ts").ScrapedJob;
  imported_at: string;
  status: "pending" | "imported" | "failed" | "skipped";
  error_message: string | null;
};
