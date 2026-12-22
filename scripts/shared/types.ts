/**
 * Shared types for all job scrapers.
 */

export type ScrapedJob = {
  // Unique identifier from source (used for deduplication)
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
  employmentType: string | null;
  accommodation: boolean;

  // Source info
  sourceUrl: string;
  postedDate: string | null;

  // Tags extracted from listing
  tags: string[];

  // Position given by the source; looked up from `location` when absent
  coordinates?: { latitude: number; longitude: number } | null;
};

/** What one source returned, before anything is written to the database. */
export type SourceBatch = {
  source: string;
  jobs: ScrapedJob[];
  /** Items the feed or listing page offered, before any filtering. */
  fetched: number;
  /** Items dropped by the source adapter (irrelevant, unusable, duplicate). */
  skipped: number;
  errors: string[];
};

export type SourceResult = {
  source: string;
  fetched: number;
  imported: number;
  /** Already imported and still in the feed: expiry pushed forward. */
  refreshed: number;
  skipped: number;
  failed: number;
  errors: string[];
};

// Merged CATEGORY_MAPPING — union of all keys from both scrapers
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
  bartender: "hospitality",
  "bar staff": "hospitality",
  housekeeper: "hospitality",
  housekeeping: "hospitality",
  dishwasher: "hospitality",
  waitress: "hospitality",
  waiter: "hospitality",
  barista: "hospitality",
  reception: "hospitality",
  "front desk": "hospitality",
  "food and beverage": "hospitality",
  "wait staff": "hospitality",
  baker: "hospitality",
  "front of house": "hospitality",
  barmen: "hospitality",
  hostess: "hospitality",

  // Agriculture
  farm: "agriculture",
  picker: "agriculture",
  picking: "agriculture",
  pruning: "agriculture",
  packhouse: "agriculture",
  milker: "agriculture",
  crop: "agriculture",
  winery: "agriculture",
  glasshouse: "agriculture",
  farmhand: "agriculture",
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

  // Tourism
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
  "summer camp": "tourism",
  "camp counselor": "tourism",
  "park ranger": "tourism",
  cruise: "tourism",

  // Retail
  retail: "retail",
  sales: "retail",
  shop: "retail",
  store: "retail",
  cashier: "retail",

  // Construction
  construction: "construction",
  builder: "construction",
  carpentry: "construction",
  plumber: "construction",
  electrician: "construction",
  labourer: "construction",
  forklift: "construction",
  "scissor lift": "construction",
  scaffolder: "construction",
  labor: "construction",

  // Healthcare
  healthcare: "healthcare",
  nursing: "healthcare",
  carer: "healthcare",
  caregiver: "healthcare",
  "care assistant": "healthcare",
  nurse: "healthcare",
  "aged care": "healthcare",
  "support worker": "healthcare",

  // Education
  teaching: "education",
  tutor: "education",
  instructor: "education",
  education: "education",
  nanny: "education",
  "au pair": "education",
  esl: "education",
  "english teacher": "education",
  teacher: "education",

  // Remote
  remote: "remote",
  freelance: "remote",
};

// DURATION_MAPPING — words used by structured "duration" fields. Must match the
// app's buckets: "1-3 months" | "3-6 months" | "6+ months" | "permanent".
export const DURATION_MAPPING: Record<string, string> = {
  permanent: "permanent",
  contract: "3-6 months",
  seasonal: "1-3 months",
  temporary: "1-3 months",
  "fixed term": "3-6 months",
  ongoing: "permanent",
  summer: "1-3 months",
  winter: "1-3 months",
};

// EMPLOYMENT_MAPPING — work-hours type, stored separately in employment_type.
// Values must match the app's EMPLOYMENT_TYPES: "FULL_TIME" | "PART_TIME".
export const EMPLOYMENT_MAPPING: Record<string, string> = {
  casual: "PART_TIME",
  "part time": "PART_TIME",
  "part-time": "PART_TIME",
  "full time": "FULL_TIME",
  "full-time": "FULL_TIME",
};
