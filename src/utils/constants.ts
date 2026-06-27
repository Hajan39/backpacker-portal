// Single source of truth for job taxonomy — used by the job form and filters.
// Values must match exactly what is stored in the `jobs` table (and what the
// scrapers emit), since filters compare against the stored value.
export const JOB_CATEGORIES = [
  { value: "hospitality", label: "Hospitality" },
  { value: "agriculture", label: "Agriculture" },
  { value: "tourism", label: "Tourism" },
  { value: "retail", label: "Retail" },
  { value: "construction", label: "Construction" },
  { value: "healthcare", label: "Healthcare" },
  { value: "education", label: "Education" },
  { value: "remote", label: "Remote Work" },
  { value: "other", label: "Other" },
] as const;

// Contract length. `permanent` is the neutral fallback when no length is known.
export const JOB_DURATIONS = [
  { value: "1-3 months", label: "1-3 months" },
  { value: "3-6 months", label: "3-6 months" },
  { value: "6+ months", label: "6+ months" },
  { value: "permanent", label: "Permanent position" },
] as const;

// Work-hours type, stored separately from duration.
export const EMPLOYMENT_TYPES = [
  { value: "FULL_TIME", label: "Full Time" },
  { value: "PART_TIME", label: "Part Time" },
] as const;

export const CONTINENTS = [
  { value: "europe", label: "Europe" },
  { value: "asia", label: "Asia" },
  { value: "america", label: "America" },
  { value: "oceania", label: "Oceania" },
  { value: "africa", label: "Africa" },
] as const;

export const ROUTES = {
  HOME: "/",
  JOBS: "/marketplace/jobs",
  AUTH_LOGIN: "/auth/login",
  AUTH_REGISTER: "/auth/register",
} as const;
