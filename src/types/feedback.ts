import type { Tables, TablesInsert, TablesUpdate } from "../settings/supabase";

// Type aliases for easier migration
export type Feedback = Tables<"feedback">;
export type CreateFeedbackData = TablesInsert<"feedback">;
export type UpdateFeedbackData = TablesUpdate<"feedback">;

// Extended feedback type with additional properties
export type FeedbackWithDetails = Tables<"feedback"> & {
  tags?: string[];
  upvotes?: number;
  downvotes?: number;
  comments?: FeedbackComment[];
  userName?: string;
  userEmail?: string;
  createdAt?: string;
};

export type FeedbackType =
  | "bug"
  | "feature"
  | "improvement"
  | "question"
  | "other";

export type FeedbackCategory =
  | "ui-ux"
  | "performance"
  | "functionality"
  | "mobile"
  | "accessibility"
  | "internationalization"
  | "security"
  | "documentation"
  | "other";

export type FeedbackPriority = "low" | "medium" | "high" | "critical";

export type FeedbackStatus =
  | "submitted"
  | "under-review"
  | "planned"
  | "in-progress"
  | "testing"
  | "completed"
  | "rejected"
  | "duplicate";

export type FeedbackComment = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  content: string;
  createdAt: Date;
  isStaff?: boolean;
};

export type FeedbackFilters = {
  type?: FeedbackType;
  category?: FeedbackCategory;
  priority?: FeedbackPriority;
  status?: FeedbackStatus;
  search?: string;
  sortBy?: keyof Tables<"feedback">;
  sortOrder?: "asc" | "desc";
};

export type FeedbackStats = {
  total: number;
  byType: Record<FeedbackType, number>;
  byCategory: Record<FeedbackCategory, number>;
  byPriority: Record<FeedbackPriority, number>;
  byStatus: Record<FeedbackStatus, number>;
  recentActivity: number;
  topContributors: Array<{
    userId: string;
    userName: string;
    contributions: number;
  }>;
};
