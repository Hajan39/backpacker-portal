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
