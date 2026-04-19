import type { User } from "@supabase/supabase-js";
import { supabase } from "@/settings/supabase";
import type {
  CreateReviewData,
  Review,
  ReviewFilters,
  UpdateReviewData,
  UserRatingSummary,
} from "@/types/reviews";
import { requireAuthentication } from "@/utils/auth-utils";

export const ReviewsService = {
  /**
   * Create a new review
   */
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

    return review as Review;
  },

  /**
   * Get a review by ID
   */
  async getReviewById(id: string): Promise<Review | null> {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch review: ${error.message}`);
    }

    return data as Review;
  },

  /**
   * Get reviews with optional filters
   */
  async getReviews(
    filters: ReviewFilters = {},
    limit = 20,
    offset = 0
  ): Promise<Review[]> {
    let query = supabase
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false });

    if (filters.reviewer_id) {
      query = query.eq("reviewer_id", filters.reviewer_id);
    }
    if (filters.reviewed_id) {
      query = query.eq("reviewed_id", filters.reviewed_id);
    }
    if (filters.context_type) {
      query = query.eq("context_type", filters.context_type);
    }
    if (filters.context_id) {
      query = query.eq("context_id", filters.context_id);
    }
    if (filters.min_rating) {
      query = query.gte("rating", filters.min_rating);
    }
    if (filters.max_rating) {
      query = query.lte("rating", filters.max_rating);
    }

    query = query.range(offset, offset + limit - 1);

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch reviews: ${error.message}`);
    }

    return (data as Review[]) ?? [];
  },

  /**
   * Get reviews for a specific user (reviews they received)
   */
  getReviewsForUser(userId: string, limit = 20): Promise<Review[]> {
    return this.getReviews({ reviewed_id: userId }, limit);
  },

  /**
   * Get reviews written by a specific user
   */
  getReviewsByUser(userId: string, limit = 20): Promise<Review[]> {
    return this.getReviews({ reviewer_id: userId }, limit);
  },

  /**
   * Update a review (only the reviewer can update)
   */
  async updateReview(
    id: string,
    data: UpdateReviewData,
    currentUser: User | null
  ): Promise<Review> {
    requireAuthentication(currentUser);

    // Verify the review belongs to the current user
    const existing = await this.getReviewById(id);
    if (!existing) {
      throw new Error("Review not found");
    }
    if (existing.reviewer_id !== currentUser?.id) {
      throw new Error("You can only edit your own reviews");
    }

    const updateData: Record<string, unknown> = {};
    if (data.rating !== undefined) {
      updateData.rating = data.rating;
    }
    if (data.comment !== undefined) {
      updateData.comment = data.comment;
    }
    if (data.context_type !== undefined) {
      updateData.context_type = data.context_type;
    }
    if (data.context_id !== undefined) {
      updateData.context_id = data.context_id;
    }

    const { data: review, error } = await supabase
      .from("reviews")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update review: ${error.message}`);
    }

    return review as Review;
  },

  /**
   * Delete a review (only the reviewer can delete)
   */
  async deleteReview(id: string, currentUser: User | null): Promise<void> {
    requireAuthentication(currentUser);

    const existing = await this.getReviewById(id);
    if (!existing) {
      throw new Error("Review not found");
    }
    if (existing.reviewer_id !== currentUser?.id) {
      throw new Error("You can only delete your own reviews");
    }

    const { error } = await supabase.from("reviews").delete().eq("id", id);

    if (error) {
      throw new Error(`Failed to delete review: ${error.message}`);
    }
  },

  /**
   * Get user rating summary using the database function
   */
  async getUserRating(userId: string): Promise<UserRatingSummary> {
    const { data, error } = await supabase.rpc("get_user_rating", {
      user_uuid: userId,
    });

    if (error) {
      throw new Error(`Failed to fetch user rating: ${error.message}`);
    }

    const result = Array.isArray(data) ? data[0] : data;

    if (!result) {
      return {
        user_id: userId,
        average_rating: 0,
        review_count: 0,
        rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };
    }

    // Build rating distribution from individual reviews
    const distribution = await this.getRatingDistribution(userId);

    return {
      user_id: userId,
      average_rating: result.average_rating ?? 0,
      review_count: result.review_count ?? 0,
      rating_distribution: distribution,
    };
  },

  /**
   * Get rating distribution for a user
   */
  async getRatingDistribution(
    userId: string
  ): Promise<{ 1: number; 2: number; 3: number; 4: number; 5: number }> {
    const { data, error } = await supabase
      .from("reviews")
      .select("rating")
      .eq("reviewed_id", userId);

    if (error) {
      return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    }

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const review of data ?? []) {
      const r = review.rating as 1 | 2 | 3 | 4 | 5;
      if (r >= 1 && r <= 5) {
        distribution[r] += 1;
      }
    }

    return distribution;
  },

  /**
   * Check if a user has already reviewed another user in a specific context
   */
  async hasReviewed(
    reviewerId: string,
    reviewedId: string,
    contextType?: string,
    contextId?: string
  ): Promise<boolean> {
    let query = supabase
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("reviewer_id", reviewerId)
      .eq("reviewed_id", reviewedId);

    if (contextType) {
      query = query.eq("context_type", contextType);
    }
    if (contextId) {
      query = query.eq("context_id", contextId);
    }

    const { count, error } = await query;

    if (error) {
      return false;
    }

    return (count ?? 0) > 0;
  },
};
