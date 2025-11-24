import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/auth/auth-context";
import { FeedbackService } from "../../services/feedback/feedback-service";
import { Button } from "../ui/button";

type FeedbackVotesProps = {
  feedbackId: string;
};

export const FeedbackVotes: React.FC<FeedbackVotesProps> = ({ feedbackId }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [isVoting, setIsVoting] = useState(false);

  const feedbackService = new FeedbackService();

  // Fetch vote counts
  const { data: voteCounts } = useQuery({
    queryKey: ["feedback-votes", feedbackId],
    queryFn: () => feedbackService.getVoteCounts(feedbackId),
    initialData: { upvotes: 0, downvotes: 0 },
  });

  // Fetch user's vote
  const { data: userVote } = useQuery({
    queryKey: ["feedback-user-vote", feedbackId, currentUser?.id],
    queryFn: () =>
      currentUser
        ? feedbackService.getUserVote(feedbackId, currentUser.id)
        : null,
    enabled: !!currentUser,
  });

  const handleVote = async (type: "upvote" | "downvote") => {
    if (!currentUser) {
      return;
    }

    setIsVoting(true);
    try {
      if (type === "upvote") {
        await feedbackService.upvoteFeedback(feedbackId, currentUser.id);
      } else {
        await feedbackService.downvoteFeedback(feedbackId, currentUser.id);
      }

      // Invalidate queries to refetch
      await queryClient.invalidateQueries({
        queryKey: ["feedback-votes", feedbackId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["feedback-user-vote", feedbackId, currentUser.id],
      });
    } catch (error) {
      console.error("Failed to vote:", error);
    } finally {
      setIsVoting(false);
    }
  };

  const getUpvoteTitle = () => {
    if (!currentUser) {
      return t("feedback.loginToVote", "Login to vote");
    }
    return userVote === "upvote"
      ? t("feedback.removeUpvote", "Remove upvote")
      : t("feedback.upvote", "Upvote");
  };

  const getDownvoteTitle = () => {
    if (!currentUser) {
      return t("feedback.loginToVote", "Login to vote");
    }
    return userVote === "downvote"
      ? t("feedback.removeDownvote", "Remove downvote")
      : t("feedback.downvote", "Downvote");
  };

  return (
    <div className="flex items-center gap-4">
      {/* Upvote Button */}
      <Button
        className="flex items-center gap-2"
        disabled={!currentUser || isVoting}
        onClick={() => handleVote("upvote")}
        size="sm"
        title={getUpvoteTitle()}
        variant={userVote === "upvote" ? "default" : "outline"}
      >
        <ThumbsUp className="h-4 w-4" />
        <span>{voteCounts?.upvotes || 0}</span>
      </Button>

      {/* Downvote Button */}
      <Button
        className="flex items-center gap-2"
        disabled={!currentUser || isVoting}
        onClick={() => handleVote("downvote")}
        size="sm"
        title={getDownvoteTitle()}
        variant={userVote === "downvote" ? "destructive" : "outline"}
      >
        <ThumbsDown className="h-4 w-4" />
        <span>{voteCounts?.downvotes || 0}</span>
      </Button>

      {/* Vote Help Text */}
      {!currentUser && (
        <p className="text-gray-500 text-xs">
          {t("feedback.loginToVoteMessage", "Login to vote")}
        </p>
      )}
    </div>
  );
};
