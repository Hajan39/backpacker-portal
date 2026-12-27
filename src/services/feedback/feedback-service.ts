import { supabase } from "@/settings/supabase";
import type {
  Feedback,
  FeedbackCategory,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackType,
} from "@/types/feedback";
import { cleanSearchTerm } from "@/utils/postgrest";
import { handleNetworkError } from "@/utils/supabase-helpers";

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
        priority: feedback.priority || "medium",
        status: feedback.status || "submitted",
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
      search?: string;
    } = {},
    limit = 20
  ): Promise<Feedback[]> {
    try {
      let query = supabase
        .from("feedback")
        .select("*, feedback_votes(vote_type)");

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

      const search = cleanSearchTerm(filters.search ?? "");
      if (search) {
        query = query.or(
          `title.ilike.%${search}%,description.ilike.%${search}%`
        );
      }

      // Apply sorting
      const sortBy = filters.sortBy || "created_at";
      const sortOrder = filters.sortOrder || "desc";
      query = query.order(sortBy, { ascending: sortOrder === "asc" });

      query = query.order("id").limit(limit);

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch feedback list: ${error.message}`);
      }

      return data.map(({ feedback_votes: votes, ...feedback }) => {
        const count = (type: string) =>
          votes.filter((v) => v.vote_type === type).length;
        return {
          ...feedback,
          upvotes: count("upvote"),
          downvotes: count("downvote"),
        } as Feedback;
      });
    } catch (error) {
      handleNetworkError("Failed to fetch feedback list", error);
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
}

export const feedbackService = new FeedbackService();
