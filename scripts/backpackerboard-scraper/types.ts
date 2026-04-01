/**
 * BackpackerBoard Job Scraper Types
 */

export type ScrapedJob = {
  // Unique identifier from BackpackerBoard (used for deduplication)
  externalId: string;

  // Job details
  title: string;
  company: string;
  location: string;
  description: string;

  // Salary info
  salaryText: string | null;
  salaryAmount: number | null;
  salaryCurrency: string | null;
  salaryFrequency: string | null;

  // Categorization
  category: string;
  duration: string;
  accommodation: boolean;

  // Source info
  sourceUrl: string;
  postedDate: string | null;

  // Tags extracted from listing
  tags: string[];
};

export type ImportResult = {
  success: boolean;
  totalScraped: number;
  newJobs: number;
  skippedJobs: number;
  errors: string[];
};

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

// Mapping from BackpackerBoard categories to our categories
export const CATEGORY_MAPPING: Record<string, string> = {
  // Hospitality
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

  // Agriculture
  farm: "agriculture",
  "fruit picking": "agriculture",
  vineyard: "agriculture",
  harvest: "agriculture",
  orchard: "agriculture",
  seasonal: "agriculture",
  kiwifruit: "agriculture",
  wine: "agriculture",
  dairy: "agriculture",
  farming: "agriculture",
  agriculture: "agriculture",

  // Tourism
  tour: "tourism",
  guide: "tourism",
  adventure: "tourism",
  travel: "tourism",
  kayak: "tourism",
  diving: "tourism",
  ski: "tourism",
  snowboard: "tourism",

  // Retail
  retail: "retail",
  sales: "retail",
  shop: "retail",
  store: "retail",

  // Construction
  construction: "construction",
  building: "construction",
  carpentry: "construction",
  plumber: "construction",
  electrician: "construction",
  labourer: "construction",
  labor: "construction",

  // Healthcare
  healthcare: "healthcare",
  nursing: "healthcare",
  care: "healthcare",
  "aged care": "healthcare",
  "support worker": "healthcare",

  // Education
  teaching: "education",
  tutor: "education",
  instructor: "education",
  education: "education",
  nanny: "education",
  "au pair": "education",

  // Remote
  remote: "remote",
  online: "remote",
  freelance: "remote",
};

// Duration mapping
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
};
