import { useQuery } from "@tanstack/react-query";
import { MessageSquare, Trash2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/auth/auth-context";
import { FeedbackService } from "../../services/feedback/feedback-service";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

type FeedbackCommentsProps = {
  feedbackId: string;
};

export const FeedbackComments: React.FC<FeedbackCommentsProps> = ({
  feedbackId,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const feedbackService = new FeedbackService();

  // Fetch comments
  const {
    data: comments = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["feedback-comments", feedbackId],
    queryFn: () => feedbackService.getComments(feedbackId),
  });

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(currentUser && newComment.trim())) {
      return;
    }

    setIsSubmitting(true);
    try {
      await feedbackService.addComment(feedbackId, {
        text: newComment.trim(),
        userId: currentUser.id,
      });
      setNewComment("");
      await refetch();
    } catch (error) {
      console.error("Failed to add comment:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!currentUser) {
      return;
    }

    try {
      await feedbackService.removeComment(feedbackId, commentId);
      await refetch();
    } catch (error) {
      console.error("Failed to delete comment:", error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-gray-500" />
        <h4 className="font-medium text-gray-900">
          {t("feedback.comments", "Comments")} ({comments.length})
        </h4>
      </div>

      {/* Add Comment Form */}
      {currentUser && (
        <form className="space-y-2" onSubmit={handleSubmitComment}>
          <Textarea
            className="min-h-20 w-full"
            disabled={isSubmitting}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={t(
              "feedback.addCommentPlaceholder",
              "Add your comment..."
            )}
            value={newComment}
          />
          <div className="flex justify-end">
            <Button disabled={!newComment.trim() || isSubmitting} type="submit">
              {isSubmitting
                ? t("feedback.submitting", "Submitting...")
                : t("feedback.addComment", "Add Comment")}
            </Button>
          </div>
        </form>
      )}

      {/* Comments List */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div className="animate-pulse rounded-lg bg-gray-100 p-4" key={i}>
              <div className="mb-2 h-4 w-24 rounded bg-gray-200" />
              <div className="h-3 w-full rounded bg-gray-200" />
              <div className="mt-1 h-3 w-3/4 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && comments.length === 0 && (
        <div className="rounded-lg border-2 border-gray-200 border-dashed p-8 text-center">
          <MessageSquare className="mx-auto mb-2 h-12 w-12 text-gray-300" />
          <p className="text-gray-500 text-sm">
            {t("feedback.noComments", "No comments yet")}
          </p>
          {currentUser && (
            <p className="mt-1 text-gray-400 text-xs">
              {t("feedback.beFirstToComment", "Be the first to comment!")}
            </p>
          )}
        </div>
      )}

      {!isLoading && comments.length > 0 && (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div
              className="rounded-lg border border-gray-200 bg-white p-4"
              key={comment.id}
            >
              <div className="mb-2 flex items-start justify-between">
                <div className="flex-1">
                  <p className="font-medium text-gray-900 text-sm">
                    {comment.user_id === currentUser?.id
                      ? t("feedback.you", "You")
                      : t("feedback.user", "User")}
                  </p>
                  <p className="text-gray-500 text-xs">
                    {comment.created_at
                      ? new Date(comment.created_at).toLocaleDateString()
                      : ""}
                  </p>
                </div>
                {comment.user_id === currentUser?.id && (
                  <button
                    className="text-gray-400 transition-colors hover:text-red-500"
                    onClick={() => handleDeleteComment(comment.id)}
                    title={t("feedback.deleteComment", "Delete comment")}
                    type="button"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="whitespace-pre-wrap text-gray-700 text-sm">
                {comment.text}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
