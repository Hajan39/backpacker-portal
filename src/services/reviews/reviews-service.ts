import { supabase } from "../../settings/supabase";
import type {
  CreateReviewData,
  Review,
  ReviewFilters,
  ReviewWithUsers,
  UpdateReviewData,
  UserRatingSummary,
} from "../../types/reviews";

/**
 * Reviews Service - Manages user reviews and ratings
 */

// =====================================================
// CREATE
// =====================================================

export async function createReview(data: CreateReviewData): Promise<Review> {
  // Validate that user is not reviewing themselves
  if (data.reviewer_id === data.reviewed_id) {
    throw new Error("Cannot review yourself");
  }

  const { data: review, error } = await supabase
    .from("reviews")
    .insert(data)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create review: ${error.message}`);
  }

  return review;
}

// =====================================================
// READ
// =====================================================

export async function getReview(reviewId: string): Promise<Review> {
  const { data: review, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("id", reviewId)
    .single();

  if (error) {
    throw new Error(`Failed to fetch review: ${error.message}`);
  }

  if (!review) {
    throw new Error("Review not found");
  }

  return review;
}

export async function getReviewWithUsers(
  reviewId: string
): Promise<ReviewWithUsers> {
  const { data: review, error } = await supabase
    .from("reviews")
    .select(
      `
      *,
      reviewer:users!reviewer_id (
        id,
        name,
        profile_picture
      ),
      reviewed:users!reviewed_id (
        id,
        name,
        profile_picture
      )
    `
    )
    .eq("id", reviewId)
    .single();

  if (error) {
    throw new Error(`Failed to fetch review: ${error.message}`);
  }

  if (!review) {
    throw new Error("Review not found");
  }

  return review;
}

export async function getUserReviews(
  userId: string,
  filters?: ReviewFilters
): Promise<Review[]> {
  try {
    let query = supabase.from("reviews").select("*").eq("reviewed_id", userId);

    if (filters?.context_type) {
      query = query.eq("context_type", filters.context_type);
    }

    if (filters?.context_id) {
      query = query.eq("context_id", filters.context_id);
    }

    if (filters?.min_rating) {
      query = query.gte("rating", filters.min_rating);
    }

    if (filters?.max_rating) {
      query = query.lte("rating", filters.max_rating);
    }

    query = query.order("created_at", { ascending: false });

    const { data: reviews, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch user reviews: ${error.message}`);
    }

    return reviews || [];
  } catch (error) {
    // If it's a network error, provide more context
    if (
      error instanceof TypeError &&
      error.message.includes("Failed to fetch")
    ) {
      throw new Error(
        "Failed to fetch user reviews: Network error. Please check your internet connection and Supabase configuration."
      );
    }
    throw error;
  }
}

export async function getReviewsByReviewer(
  reviewerId: string
): Promise<Review[]> {
  try {
    const { data: reviews, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("reviewer_id", reviewerId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch reviews by reviewer: ${error.message}`);
    }

    return reviews || [];
  } catch (error) {
    // If it's a network error, provide more context
    if (
      error instanceof TypeError &&
      error.message.includes("Failed to fetch")
    ) {
      throw new Error(
        "Failed to fetch reviews: Network error. Please check your internet connection and Supabase configuration."
      );
    }
    throw error;
  }
}

export async function getAverageRating(userId: string): Promise<number> {
  const { data, error } = await supabase.rpc("get_user_rating", {
    user_uuid: userId,
  });

  if (error) {
    throw new Error(`Failed to fetch user rating: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return 0;
  }

  return Number(data[0].average_rating) || 0;
}

export async function getUserRatingSummary(
  userId: string
): Promise<UserRatingSummary> {
  const { data, error } = await supabase.rpc("get_user_rating", {
    user_uuid: userId,
  });

  if (error) {
    throw new Error(`Failed to fetch user rating: ${error.message}`);
  }

  const averageRating = data?.[0]?.average_rating
    ? Number(data[0].average_rating)
    : 0;
  const reviewCount = data?.[0]?.review_count
    ? Number(data[0].review_count)
    : 0;

  // Get rating distribution
  const { data: reviews, error: reviewsError } = await supabase
    .from("reviews")
    .select("rating")
    .eq("reviewed_id", userId);

  if (reviewsError) {
    throw new Error(
      `Failed to fetch rating distribution: ${reviewsError.message}`
    );
  }

  const distribution = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  for (const review of reviews || []) {
    const rating = review.rating as 1 | 2 | 3 | 4 | 5;
    distribution[rating]++;
  }

  return {
    user_id: userId,
    average_rating: averageRating,
    review_count: reviewCount,
    rating_distribution: distribution,
  };
}

export async function checkExistingReview(
  reviewerId: string,
  reviewedId: string,
  contextType?: string,
  contextId?: string
): Promise<Review | null> {
  let query = supabase
    .from("reviews")
    .select("*")
    .eq("reviewer_id", reviewerId)
    .eq("reviewed_id", reviewedId);

  if (contextType) {
    query = query.eq("context_type", contextType);
  }

  if (contextId) {
    query = query.eq("context_id", contextId);
  }

  const { data: review, error } = await query.single();

  if (error || !review) {
    return null;
  }

  return review;
}

// =====================================================
// UPDATE
// =====================================================

export async function updateReview(
  reviewId: string,
  data: UpdateReviewData
): Promise<Review> {
  const { data: review, error } = await supabase
    .from("reviews")
    .update(data)
    .eq("id", reviewId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update review: ${error.message}`);
  }

  return review;
}

// =====================================================
// DELETE
// =====================================================

export async function deleteReview(reviewId: string): Promise<void> {
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);

  if (error) {
    throw new Error(`Failed to delete review: ${error.message}`);
  }
}

// =====================================================
// HELPERS
// =====================================================

export async function checkReviewOwnership(
  reviewId: string,
  userId: string
): Promise<boolean> {
  const { data: review, error } = await supabase
    .from("reviews")
    .select("reviewer_id")
    .eq("id", reviewId)
    .single();

  if (error || !review) {
    return false;
  }

  return review.reviewer_id === userId;
}

export async function canUserReview(
  reviewerId: string,
  reviewedId: string,
  contextType?: string,
  contextId?: string
): Promise<boolean> {
  // Cannot review yourself
  if (reviewerId === reviewedId) {
    return false;
  }

  // Check if review already exists
  const existingReview = await checkExistingReview(
    reviewerId,
    reviewedId,
    contextType,
    contextId
  );

  return !existingReview;
}
