import type { Tables, TablesInsert, TablesUpdate } from "@/settings/supabase";

export type JobsServiceError = Error & {
  code: "UNAUTHORIZED" | "NOT_FOUND" | "VALIDATION_ERROR" | "UNKNOWN";
};

// Application status type
export type ApplicationStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "WITHDRAWN";

// Type aliases for easier migration - prefer using Tables<> directly
export type Job = Tables<"jobs">;
export type CreateJobData = TablesInsert<"jobs">;
export type UpdateJobData = TablesUpdate<"jobs">;

export type Application = Tables<"applications">;
export type CreateApplicationData = TablesInsert<"applications">;

// Extended type with job and applicant details
export type ApplicationWithDetails = Tables<"applications"> & {
  job?: {
    id: string;
    title: string;
    company: string;
    location: string;
    /** Taken down by its author. Only in one's own applications. */
    closed_at?: string | null;
  };
  applicant?: {
    id: string;
    name: string;
    profile_picture: string | null;
    email?: string;
  };
};

// Filters for querying jobs
export type JobFilters = {
  category?: string;
  location?: string;
  accommodation?: boolean;
  duration?: string;
  employment_type?: string;
  title?: string;
  /** ISO-3166 alpha-2, e.g. "AU". */
  country?: string;
  /** A job must have every one of these. */
  perks?: JobPerk[];
};

export const JOB_PERKS = [
  "accommodation",
  "meals",
  "no_experience",
  "seasonal",
  "working_holiday",
  "visa_sponsorship",
  "ski",
  "summer",
  "immediate_start",
] as const;

export type JobPerk = (typeof JOB_PERKS)[number];

/** Number of listed jobs per filter value, from `job_facets()`. */
export type JobFacets = {
  country: Record<string, number>;
  category: Record<string, number>;
  perk: Record<string, number>;
};
