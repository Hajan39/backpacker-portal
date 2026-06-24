// SiteConfig is specific to the generic multi-site scraper.
// Shared types (ScrapedJob, ImportResult, CATEGORY_MAPPING, DURATION_MAPPING)
// live in ../shared/types.ts — import from there directly.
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
  /** Extra pages to visit for collecting job links (in addition to listingUrl) */
  seedUrls?: string[];
  /** Minimum path segments required in job URLs (filters out category/landing pages) */
  minPathSegments?: number;
};
