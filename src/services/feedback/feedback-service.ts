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
      if (error instanceof TypeError && error.message.includes("Failed to fetch")) {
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
   * Note: Comments functionality requires additional table structure
   * This is a placeholder for future implementation
   */
  async addComment(
    _feedbackId: string,
    _comment: { text: string; userId: string; userName: string }
  ): Promise<void> {
    console.warn(
      "Comments functionality not yet implemented in Supabase migration"
    );
    return;
  }

  /**
   * Remove comment from feedback
   * Note: Comments functionality requires additional table structure
   * This is a placeholder for future implementation
   */
  async removeComment(_feedbackId: string, _commentId: string): Promise<void> {
    console.warn(
      "Comments functionality not yet implemented in Supabase migration"
    );
    return;
  }

  /**
   * Upvote feedback
   * Note: Upvotes functionality requires additional table structure
   * This is a placeholder for future implementation
   */
  async upvoteFeedback(_id: string): Promise<void> {
    console.warn(
      "Upvotes functionality not yet implemented in Supabase migration"
    );
    return;
  }

  /**
   * Downvote feedback
   * Note: Downvotes functionality requires additional table structure
   * This is a placeholder for future implementation
   */
  async downvoteFeedback(_id: string): Promise<void> {
    console.warn(
      "Downvotes functionality not yet implemented in Supabase migration"
    );
    return;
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
        stats.byType[item.type as FeedbackType]++;
      }
      if (
        item.category &&
        stats.byCategory[item.category as FeedbackCategory] !== undefined
      ) {
        stats.byCategory[item.category as FeedbackCategory]++;
      }
      if (
        item.priority &&
        stats.byPriority[item.priority as FeedbackPriority] !== undefined
      ) {
        stats.byPriority[item.priority as FeedbackPriority]++;
      }
      if (
        item.status &&
        stats.byStatus[item.status as FeedbackStatus] !== undefined
      ) {
        stats.byStatus[item.status as FeedbackStatus]++;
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
