export const JOB_CATEGORIES = [
  { value: "hospitality", label: "Hospitality" },
  { value: "agriculture", label: "Agriculture" },
  { value: "tourism", label: "Tourism" },
  { value: "retail", label: "Retail" },
  { value: "construction", label: "Construction" },
  { value: "healthcare", label: "Healthcare" },
  { value: "education", label: "Education" },
  { value: "remote", label: "Remote Work" },
] as const;

export const JOB_DURATIONS = [
  { value: "short", label: "1-3 months" },
  { value: "medium", label: "3-6 months" },
  { value: "long", label: "6+ months" },
  { value: "permanent", label: "Permanent" },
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
