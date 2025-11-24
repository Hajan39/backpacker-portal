import { supabase } from "@/settings/supabase";
import type {
  Feedback,
  FeedbackCategory,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackType,
} from "@/types/feedback";

export class FeedbackService {
  /**
   * Submit new feedback
   */
  async submitFeedback(
    feedback: Omit<
      Feedback,
      "id" | "created_at" | "updated_at" | "upvotes" | "downvotes" | "comments"
    >
  ): Promise<string> {
    const { data, error } = await supabase
      .from("feedback")
      .insert({
        user_id: feedback.user_id,
        type: feedback.type,
        category: feedback.category,
        title: feedback.title,
        description: feedback.description,
        priority: feedback.priority || "MEDIUM",
        status: feedback.status || "OPEN",
        attachments: feedback.attachments || [],
        user_agent: feedback.user_agent,
        url: feedback.url,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to submit feedback: ${error.message}`);
    }

    return data.id;
  }

  /**
   * Get feedback by ID
   */
  async getFeedback(id: string): Promise<Feedback | null> {
    const { data, error } = await supabase
      .from("feedback")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch feedback: ${error.message}`);
    }

    return data as Feedback;
  }

  /**
   * Get feedback list with filters
   */
  async getFeedbackList(
    filters: {
      type?: FeedbackType;
      category?: FeedbackCategory;
      priority?: FeedbackPriority;
      status?: FeedbackStatus;
      sortBy?: keyof Feedback;
      sortOrder?: "asc" | "desc";
    } = {},
    pageSize = 20
  ): Promise<Feedback[]> {
    try {
      let query = supabase.from("feedback").select("*");

      // Apply filters
      if (filters.type) {
        query = query.eq("type", filters.type);
      }
      if (filters.category) {
        query = query.eq("category", filters.category);
      }
      if (filters.priority) {
        query = query.eq("priority", filters.priority);
      }
      if (filters.status) {
        query = query.eq("status", filters.status);
      }

      // Apply sorting
      const sortBy = filters.sortBy || "created_at";
      const sortOrder = filters.sortOrder || "desc";
      query = query.order(sortBy, { ascending: sortOrder === "asc" });

      // Apply pagination
      query = query.limit(pageSize);

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch feedback list: ${error.message}`);
      }

      return data as Feedback[];
    } catch (error) {
      // If it's a network error, provide more context
      if (
        error instanceof TypeError &&
        error.message.includes("Failed to fetch")
      ) {
        throw new Error(
          "Failed to fetch feedback list: Network error. Please check your internet connection and Supabase configuration."
        );
      }
      throw error;
    }
  }

  /**
   * Update feedback
   */
  async updateFeedback(id: string, updates: Partial<Feedback>): Promise<void> {
    const updateData: Record<string, unknown> = {};
    if (updates.type !== undefined) {
      updateData.type = updates.type;
    }
    if (updates.category !== undefined) {
      updateData.category = updates.category;
    }
    if (updates.title !== undefined) {
      updateData.title = updates.title;
    }
    if (updates.description !== undefined) {
      updateData.description = updates.description;
    }
    if (updates.priority !== undefined) {
      updateData.priority = updates.priority;
    }
    if (updates.status !== undefined) {
      updateData.status = updates.status;
    }
    if (updates.attachments !== undefined) {
      updateData.attachments = updates.attachments;
    }

    const { error } = await supabase
      .from("feedback")
      .update(updateData)
      .eq("id", id);

    if (error) {
      throw new Error(`Failed to update feedback: ${error.message}`);
    }
  }

  /**
   * Delete feedback
   */
  async deleteFeedback(id: string): Promise<void> {
    const { error } = await supabase.from("feedback").delete().eq("id", id);

    if (error) {
      throw new Error(`Failed to delete feedback: ${error.message}`);
    }
  }

  /**
   * Add comment to feedback
   */
  async addComment(
    feedbackId: string,
    comment: { text: string; userId: string }
  ): Promise<{ id: string }> {
    const { data, error } = await supabase
      .from("feedback_comments")
      .insert({
        feedback_id: feedbackId,
        user_id: comment.userId,
        text: comment.text,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to add comment: ${error.message}`);
    }

    return { id: data.id };
  }

  /**
   * Remove comment from feedback
   */
  async removeComment(feedbackId: string, commentId: string): Promise<void> {
    const { error } = await supabase
      .from("feedback_comments")
      .delete()
      .eq("id", commentId)
      .eq("feedback_id", feedbackId);

    if (error) {
      throw new Error(`Failed to remove comment: ${error.message}`);
    }
  }

  /**
   * Get comments for feedback
   */
  async getComments(feedbackId: string): Promise<
    Array<{
      id: string;
      feedback_id: string;
      text: string;
      user_id: string;
      created_at: string | null;
      updated_at: string | null;
    }>
  > {
    const { data, error } = await supabase
      .from("feedback_comments")
      .select("*")
      .eq("feedback_id", feedbackId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch comments: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Upvote feedback
   * If user already downvoted, changes vote to upvote
   * If user already upvoted, removes the vote
   */
  async upvoteFeedback(feedbackId: string, userId: string): Promise<void> {
    // Check if user already voted
    const { data: existingVote } = await supabase
      .from("feedback_votes")
      .select("*")
      .eq("feedback_id", feedbackId)
      .eq("user_id", userId)
      .single();

    if (existingVote) {
      if (existingVote.vote_type === "upvote") {
        // Remove upvote (toggle off)
        await supabase
          .from("feedback_votes")
          .delete()
          .eq("id", existingVote.id);
      } else {
        // Change downvote to upvote
        await supabase
          .from("feedback_votes")
          .update({ vote_type: "upvote" })
          .eq("id", existingVote.id);
      }
    } else {
      // Add new upvote
      const { error } = await supabase.from("feedback_votes").insert({
        feedback_id: feedbackId,
        user_id: userId,
        vote_type: "upvote",
      });

      if (error) {
        throw new Error(`Failed to upvote feedback: ${error.message}`);
      }
    }
  }

  /**
   * Downvote feedback
   * If user already upvoted, changes vote to downvote
   * If user already downvoted, removes the vote
   */
  async downvoteFeedback(feedbackId: string, userId: string): Promise<void> {
    // Check if user already voted
    const { data: existingVote } = await supabase
      .from("feedback_votes")
      .select("*")
      .eq("feedback_id", feedbackId)
      .eq("user_id", userId)
      .single();

    if (existingVote) {
      if (existingVote.vote_type === "downvote") {
        // Remove downvote (toggle off)
        await supabase
          .from("feedback_votes")
          .delete()
          .eq("id", existingVote.id);
      } else {
        // Change upvote to downvote
        await supabase
          .from("feedback_votes")
          .update({ vote_type: "downvote" })
          .eq("id", existingVote.id);
      }
    } else {
      // Add new downvote
      const { error } = await supabase.from("feedback_votes").insert({
        feedback_id: feedbackId,
        user_id: userId,
        vote_type: "downvote",
      });

      if (error) {
        throw new Error(`Failed to downvote feedback: ${error.message}`);
      }
    }
  }

  /**
   * Get vote counts for feedback
   */
  async getVoteCounts(
    feedbackId: string
  ): Promise<{ upvotes: number; downvotes: number }> {
    const { data, error } = await supabase
      .from("feedback_votes")
      .select("vote_type")
      .eq("feedback_id", feedbackId);

    if (error) {
      throw new Error(`Failed to fetch vote counts: ${error.message}`);
    }

    const upvotes = data.filter(
      (v: { vote_type: string }) => v.vote_type === "upvote"
    ).length;
    const downvotes = data.filter(
      (v: { vote_type: string }) => v.vote_type === "downvote"
    ).length;

    return { upvotes, downvotes };
  }

  /**
   * Get user's vote for feedback
   */
  async getUserVote(
    feedbackId: string,
    userId: string
  ): Promise<"upvote" | "downvote" | null> {
    const { data } = await supabase
      .from("feedback_votes")
      .select("vote_type")
      .eq("feedback_id", feedbackId)
      .eq("user_id", userId)
      .single();

    return data ? (data.vote_type as "upvote" | "downvote") : null;
  }

  /**
   * Get feedback statistics
   */
  async getFeedbackStats(): Promise<{
    total: number;
    byType: Record<FeedbackType, number>;
    byCategory: Record<FeedbackCategory, number>;
    byPriority: Record<FeedbackPriority, number>;
    byStatus: Record<FeedbackStatus, number>;
  }> {
    const { data, error } = await supabase.from("feedback").select("*");

    if (error) {
      throw new Error(`Failed to fetch feedback stats: ${error.message}`);
    }

    const stats = {
      total: data.length,
      byType: {
        bug: 0,
        feature: 0,
        improvement: 0,
        question: 0,
        other: 0,
      } as Record<FeedbackType, number>,
      byCategory: {
        "ui-ux": 0,
        performance: 0,
        functionality: 0,
        mobile: 0,
        accessibility: 0,
        internationalization: 0,
        security: 0,
        documentation: 0,
        other: 0,
      } as Record<FeedbackCategory, number>,
      byPriority: {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      } as Record<FeedbackPriority, number>,
      byStatus: {
        submitted: 0,
        "under-review": 0,
        planned: 0,
        "in-progress": 0,
        testing: 0,
        completed: 0,
        rejected: 0,
        duplicate: 0,
      } as Record<FeedbackStatus, number>,
    };

    for (const item of data) {
      if (item.type && stats.byType[item.type as FeedbackType] !== undefined) {
        stats.byType[item.type as FeedbackType] += 1;
      }
      if (
        item.category &&
        stats.byCategory[item.category as FeedbackCategory] !== undefined
      ) {
        stats.byCategory[item.category as FeedbackCategory] += 1;
      }
      if (
        item.priority &&
        stats.byPriority[item.priority as FeedbackPriority] !== undefined
      ) {
        stats.byPriority[item.priority as FeedbackPriority] += 1;
      }
      if (
        item.status &&
        stats.byStatus[item.status as FeedbackStatus] !== undefined
      ) {
        stats.byStatus[item.status as FeedbackStatus] += 1;
      }
    }

    return stats;
  }

  /**
   * Search feedback by text
   */
  async searchFeedback(
    searchTerm: string,
    filters: {
      type?: FeedbackType;
      category?: FeedbackCategory;
      priority?: FeedbackPriority;
      status?: FeedbackStatus;
      sortBy?: keyof Feedback;
      sortOrder?: "asc" | "desc";
    } = {}
  ): Promise<Feedback[]> {
    let query = supabase.from("feedback").select("*");

    // Apply filters
    if (filters.type) {
      query = query.eq("type", filters.type);
    }
    if (filters.category) {
      query = query.eq("category", filters.category);
    }
    if (filters.priority) {
      query = query.eq("priority", filters.priority);
    }
    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    // Apply text search
    const search = searchTerm.toLowerCase();
    query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);

    // Apply sorting
    const sortBy = filters.sortBy || "created_at";
    const sortOrder = filters.sortOrder || "desc";
    query = query.order(sortBy, { ascending: sortOrder === "asc" });

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to search feedback: ${error.message}`);
    }

    return data as Feedback[];
  }
}

export const feedbackService = new FeedbackService();
