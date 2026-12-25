import type { User } from "@supabase/supabase-js";
import { supabase } from "@/settings/supabase";
import type { CreateReviewData, Review } from "@/types/reviews";
import { requireAuthentication } from "@/utils/auth-utils";

/**
 * Ratings a member writes. What others say about somebody comes from
 * `member_reviews` in the trust service: the table shows only own rows, and
 * the database accepts a rating only after a finished sale or loan.
 */
export const ReviewsService = {
  async createReview(
    data: CreateReviewData,
    currentUser: User | null
  ): Promise<Review> {
    requireAuthentication(currentUser);

    if (data.reviewer_id === data.reviewed_id) {
      throw new Error("You cannot review yourself");
    }

    const { data: review, error } = await supabase
      .from("reviews")
      .insert({
        reviewer_id: data.reviewer_id,
        reviewed_id: data.reviewed_id,
        rating: data.rating,
        comment: data.comment ?? null,
        context_type: data.context_type ?? null,
        context_id: data.context_id ?? null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create review: ${error.message}`);
    }

    return review;
  },

  async getReviewsByUser(userId: string, limit = 20): Promise<Review[]> {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("reviewer_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch reviews: ${error.message}`);
    }

    return data;
  },
};
