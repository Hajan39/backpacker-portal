import type { Tables, TablesInsert, TablesUpdate } from "../settings/supabase";

export type Job = Tables<"jobs">;
export type CreateJobData = TablesInsert<"jobs">;
export type UpdateJobData = TablesUpdate<"jobs">;

export type JobsServiceError = Error & {
  code: "UNAUTHORIZED" | "NOT_FOUND" | "VALIDATION_ERROR" | "UNKNOWN";
};

// =====================================================
// APPLICATION TYPES (Job Applications)
// =====================================================

// Database types
export type Application = Tables<"applications">;
export type CreateApplicationData = TablesInsert<"applications">;
export type UpdateApplicationData = TablesUpdate<"applications">;

// Application status enum
export enum ApplicationStatus {
  PENDING = "PENDING",
  ACCEPTED = "ACCEPTED",
  REJECTED = "REJECTED",
  WITHDRAWN = "WITHDRAWN",
}

// Extended type with job and applicant details
export type ApplicationWithDetails = Application & {
  job?: {
    id: string;
    title: string;
    company: string;
    location: string;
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
  title?: string;
};
