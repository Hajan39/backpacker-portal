import type { Tables, TablesInsert, TablesUpdate } from "../settings/supabase";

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
export type UpdateApplicationData = TablesUpdate<"applications">;

// Extended type with job and applicant details
export type ApplicationWithDetails = Tables<"applications"> & {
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
  employment_type?: string;
  title?: string;
};
