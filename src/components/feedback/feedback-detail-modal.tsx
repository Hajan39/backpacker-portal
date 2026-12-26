import {
  Bug,
  MessageSquare,
  Settings,
  Star,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { FeedbackWithDetails } from "@/types/feedback";

type FeedbackDetailModalProps = {
  feedback: FeedbackWithDetails | null;
  onClose: () => void;
};

const FeedbackDetailModal: React.FC<FeedbackDetailModalProps> = ({
  feedback,
  onClose,
}) => {
  const { t } = useTranslation();

  if (!feedback) {
    return null;
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "bug":
        return <Bug className="h-5 w-5 text-danger" />;
      case "feature":
        return <Star className="h-5 w-5 text-warning" />;
      case "improvement":
        return <Settings className="h-5 w-5 text-primary" />;
      case "question":
        return <MessageSquare className="h-5 w-5 text-success" />;
      default:
        return <Settings className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "bug":
        return t("feedback.types.bug", "Bug Report");
      case "feature":
        return t("feedback.types.feature", "Feature Request");
      case "improvement":
        return t("feedback.types.improvement", "Improvement");
      case "question":
        return t("feedback.types.question", "Question");
      default:
        return t("feedback.types.other", "Other");
    }
  };

  const getCategoryLabel = (category: string | null): string => {
    if (!category) {
      return t("feedback.categories.other", "Other");
    }
    switch (category) {
      case "ui-ux":
        return t("feedback.categories.ui-ux", "UI/UX");
      case "performance":
        return t("feedback.categories.performance", "Performance");
      case "functionality":
        return t("feedback.categories.functionality", "Functionality");
      case "mobile":
        return t("feedback.categories.mobile", "Mobile");
      case "accessibility":
        return t("feedback.categories.accessibility", "Accessibility");
      case "internationalization":
        return t(
          "feedback.categories.internationalization",
          "Internationalization"
        );
      case "security":
        return t("feedback.categories.security", "Security");
      case "documentation":
        return t("feedback.categories.documentation", "Documentation");
      default:
        return t("feedback.categories.other", "Other");
    }
  };

  const getPriorityLabel = (priority: string | null): string => {
    if (!priority) {
      return t("feedback.priorities.medium", "Medium");
    }
    switch (priority) {
      case "low":
        return t("feedback.priorities.low", "Low");
      case "medium":
        return t("feedback.priorities.medium", "Medium");
      case "high":
        return t("feedback.priorities.high", "High");
      case "critical":
        return t("feedback.priorities.critical", "Critical");
      default:
        return priority;
    }
  };

  const getPriorityColor = (priority: string | null): string => {
    if (!priority) {
      return "bg-warning-soft text-warning";
    }
    switch (priority) {
      case "low":
        return "bg-success-soft text-success";
      case "medium":
        return "bg-warning-soft text-warning";
      case "high":
        return "bg-warning-soft text-warning";
      case "critical":
        return "bg-danger-soft text-danger";
      default:
        return "bg-muted text-foreground";
    }
  };

  const getStatusLabel = (status: string | null): string => {
    if (!status) {
      return t("feedback.status.submitted", "Submitted");
    }
    switch (status) {
      case "submitted":
        return t("feedback.status.submitted", "Submitted");
      case "under_review":
        return t("feedback.status.under_review", "Under Review");
      case "in_progress":
        return t("feedback.status.in_progress", "In Progress");
      case "completed":
        return t("feedback.status.completed", "Completed");
      case "rejected":
        return t("feedback.status.rejected", "Rejected");
      default:
        return status;
    }
  };

  const getStatusColor = (status: string | null): string => {
    if (!status) {
      return "bg-info-soft text-info";
    }
    switch (status) {
      case "submitted":
        return "bg-info-soft text-info";
      case "under_review":
        return "bg-warning-soft text-warning";
      case "in_progress":
        return "bg-warning-soft text-warning";
      case "completed":
        return "bg-success-soft text-success";
      case "rejected":
        return "bg-danger-soft text-danger";
      default:
        return "bg-muted text-foreground";
    }
  };

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open>
      <DialogContent aria-describedby={undefined} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("feedback.details", "Feedback Details")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start gap-3">
            {getTypeIcon(feedback.type)}
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-primary">
                {feedback.title}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="inline-flex items-center rounded-full bg-info-soft px-2 py-1 font-medium text-info text-xs">
                  {getTypeLabel(feedback.type)}
                </span>
                <span className="inline-flex items-center rounded-full bg-accent-soft px-2 py-1 font-medium text-accent text-xs">
                  {getCategoryLabel(feedback.category)}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-1 font-medium text-xs ${getPriorityColor(feedback.priority)}`}
                >
                  {getPriorityLabel(feedback.priority)}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-1 font-medium text-xs ${getStatusColor(feedback.status)}`}
                >
                  {getStatusLabel(feedback.status)}
                </span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="mb-2 font-medium text-primary">
              {t("feedback.description", "Description")}
            </h4>
            <p className="whitespace-pre-wrap text-primary">
              {feedback.description}
            </p>
          </div>

          {/* Tags */}
          {feedback.tags && feedback.tags.length > 0 && (
            <div>
              <h4 className="mb-2 font-medium text-primary">
                {t("feedback.tags", "Tags")}
              </h4>
              <div className="flex flex-wrap gap-2">
                {feedback.tags.map((tag: string) => (
                  <span
                    className="inline-flex items-center rounded-full bg-muted px-2 py-1 font-medium text-foreground text-xs"
                    key={tag}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center gap-6 border-border border-t pt-4 text-muted-foreground text-sm">
            <div className="flex items-center gap-1">
              <ThumbsUp aria-hidden="true" className="size-4" />
              <span>{feedback.upvotes || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <ThumbsDown aria-hidden="true" className="size-4" />
              <span>{feedback.downvotes || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageSquare aria-hidden="true" className="size-4" />
              <span>{feedback.comments?.length || 0}</span>
            </div>
            <div>
              {t("feedback.submittedBy", "Submitted by")}{" "}
              {feedback.userName || t("feedback.anonymous", "Anonymous")}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FeedbackDetailModal;
