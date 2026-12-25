import type { Tables, TablesInsert } from "./database.types";

/** The kind of finished deal a rating belongs to. */
export type ReviewContextType = "LISTING" | "RENTAL";

export type Rating = 1 | 2 | 3 | 4 | 5;

export type Review = Tables<"reviews">;

export type CreateReviewData = Pick<
  TablesInsert<"reviews">,
  "reviewer_id" | "reviewed_id" | "comment" | "context_id"
> & {
  rating: Rating;
  context_type: ReviewContextType;
};
