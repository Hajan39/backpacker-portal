import type { Tables, TablesInsert, TablesUpdate } from "./database.types";

// Database types
export type Review = Tables<"reviews">;
export type ReviewInsert = TablesInsert<"reviews">;
export type ReviewUpdate = TablesUpdate<"reviews">;

// Review context type enum
export enum ReviewContextType {
  JOB = "JOB",
  LISTING = "LISTING",
  OTHER = "OTHER",
}

// Rating values
export type Rating = 1 | 2 | 3 | 4 | 5;

// Application types for creating/updating reviews
export type CreateReviewData = Omit<
  ReviewInsert,
  "id" | "created_at" | "updated_at"
> & {
  rating: Rating;
};

export type UpdateReviewData = Omit<
  ReviewUpdate,
  "id" | "reviewer_id" | "reviewed_id" | "created_at" | "updated_at"
> & {
  rating?: Rating;
};

// Extended type with reviewer and reviewed user details
export type ReviewWithUsers = Review & {
  reviewer?: {
    id: string;
    name: string;
    profile_picture: string | null;
  };
  reviewed?: {
    id: string;
    name: string;
    profile_picture: string | null;
  };
};

// User rating summary (computed)
export type UserRatingSummary = {
  user_id: string;
  average_rating: number;
  review_count: number;
  rating_distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
};

// Filters for querying reviews
export type ReviewFilters = {
  reviewer_id?: string;
  reviewed_id?: string;
  context_type?: ReviewContextType;
  context_id?: string;
  min_rating?: Rating;
  max_rating?: Rating;
};

