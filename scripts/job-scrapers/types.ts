export type ScrapedJob = {
  externalId: string;
  title: string;
  company: string;
  location: string;
  description: string;
  salaryText: string | null;
  salaryAmount: number | null;
  salaryCurrency: string | null;
  salaryFrequency: string | null;
  category: string;
  duration: string;
  accommodation: boolean;
  sourceUrl: string;
  postedDate: string | null;
  tags: string[];
};

export type ImportResult = {
  source: string;
  success: boolean;
  totalScraped: number;
  newJobs: number;
  skippedJobs: number;
  errors: string[];
};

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

export const CATEGORY_MAPPING: Record<string, string> = {
  hostel: "hospitality",
  hotel: "hospitality",
  "bar work": "hospitality",
  restaurant: "hospitality",
  cafe: "hospitality",
  kitchen: "hospitality",
  chef: "hospitality",
  cook: "hospitality",
  waitress: "hospitality",
  waiter: "hospitality",
  barista: "hospitality",
  reception: "hospitality",
  "front desk": "hospitality",
  "food and beverage": "hospitality",
  farm: "agriculture",
  "fruit picking": "agriculture",
  vineyard: "agriculture",
  harvest: "agriculture",
  orchard: "agriculture",
  kiwifruit: "agriculture",
  wine: "agriculture",
  dairy: "agriculture",
  farming: "agriculture",
  agriculture: "agriculture",
  ranch: "agriculture",
  tour: "tourism",
  guide: "tourism",
  adventure: "tourism",
  travel: "tourism",
  kayak: "tourism",
  diving: "tourism",
  ski: "tourism",
  snowboard: "tourism",
  "national park": "tourism",
  resort: "tourism",
  retail: "retail",
  sales: "retail",
  shop: "retail",
  store: "retail",
  construction: "construction",
  building: "construction",
  carpentry: "construction",
  plumber: "construction",
  electrician: "construction",
  labourer: "construction",
  labor: "construction",
  healthcare: "healthcare",
  nursing: "healthcare",
  care: "healthcare",
  "aged care": "healthcare",
  "support worker": "healthcare",
  teaching: "education",
  tutor: "education",
  instructor: "education",
  education: "education",
  nanny: "education",
  "au pair": "education",
  esl: "education",
  english: "education",
  remote: "remote",
  online: "remote",
  freelance: "remote",
};

export const DURATION_MAPPING: Record<string, string> = {
  casual: "PART_TIME",
  "part time": "PART_TIME",
  "part-time": "PART_TIME",
  "full time": "FULL_TIME",
  "full-time": "FULL_TIME",
  permanent: "permanent",
  contract: "3-6 months",
  seasonal: "1-3 months",
  temporary: "1-3 months",
  "fixed term": "3-6 months",
  ongoing: "permanent",
  summer: "1-3 months",
  winter: "1-3 months",
};
