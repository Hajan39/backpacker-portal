/**
 * Job Scrapers Types
 *
 * Re-exports shared types and defines scraper-specific types.
 */

// biome-ignore lint/performance/noBarrelFile: re-exports shared types for backwards compatibility; scraper.ts and sites.ts import from here
export {
  CATEGORY_MAPPING,
  DURATION_MAPPING,
  type ImportResult,
  type ScrapedJob,
} from "../shared/types.ts";

export type SiteConfig = {
  /** Key used in imported_jobs.source (dedup) */
  source: string;
  /** Human-readable name for logs */
  name: string;
  /** Page that lists all jobs */
  listingUrl: string;
  /** Substring(s) a href must contain to be considered a job link */
  jobLinkPatterns: string[];
  /** Prefix for external IDs */
  idPrefix: string;
  /** Regex to pull a stable ID from the URL (capture group 1) */
  idRegex?: RegExp;
  /** Fallback location string when the page doesn't specify one */
  defaultLocation: string;
  /** Currency to assume when none is found in salary text */
  defaultCurrency: string;
  /** Playwright locale for the browser context */
  locale?: string;
  /** Playwright timezone for the browser context */
  timezoneId?: string;
};
