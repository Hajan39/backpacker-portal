import { Bug, MessageSquare, Settings, Star } from "lucide-react";
import type React from "react";
import { useTranslation } from "react-i18next";
import type { FeedbackWithDetails } from "../../types/feedback";
import Modal from "../ui/modal";
import { FeedbackComments } from "./feedback-comments";
import { FeedbackVotes } from "./feedback-votes";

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
        return <Bug className="h-5 w-5 text-red-500" />;
      case "feature":
        return <Star className="h-5 w-5 text-yellow-500" />;
      case "improvement":
        return <Settings className="h-5 w-5 text-blue-500" />;
      case "question":
        return <MessageSquare className="h-5 w-5 text-green-500" />;
      default:
        return <Settings className="h-5 w-5 text-gray-500" />;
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
      return "bg-yellow-100 text-yellow-800";
    }
    switch (priority) {
      case "low":
        return "bg-green-100 text-green-800";
      case "medium":
        return "bg-yellow-100 text-yellow-800";
      case "high":
        return "bg-orange-100 text-orange-800";
      case "critical":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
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
      return "bg-blue-100 text-blue-800";
    }
    switch (status) {
      case "submitted":
        return "bg-blue-100 text-blue-800";
      case "under_review":
        return "bg-yellow-100 text-yellow-800";
      case "in_progress":
        return "bg-orange-100 text-orange-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Modal
      onClose={onClose}
      open={!!feedback}
      title={t("feedback.details", "Feedback Details")}
    >
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          {getTypeIcon(feedback.type)}
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-primary-800">
              {feedback.title}
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 font-medium text-blue-800 text-xs">
                {getTypeLabel(feedback.type)}
              </span>
              <span className="inline-flex items-center rounded-full bg-purple-100 px-2 py-1 font-medium text-purple-800 text-xs">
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
          <h4 className="mb-2 font-medium text-primary-800">
            {t("feedback.description", "Description")}
          </h4>
          <p className="whitespace-pre-wrap text-primary-700">
            {feedback.description}
          </p>
        </div>

        {/* Tags */}
        {feedback.tags && feedback.tags.length > 0 && (
          <div>
            <h4 className="mb-2 font-medium text-primary-800">
              {t("feedback.tags", "Tags")}
            </h4>
            <div className="flex flex-wrap gap-2">
              {feedback.tags.map((tag: string) => (
                <span
                  className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 font-medium text-gray-800 text-xs"
                  key={tag}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Voting */}
        <div className="border-gray-200 border-t pt-4">
          <FeedbackVotes feedbackId={feedback.id} />
        </div>

        {/* Comments */}
        <div className="border-gray-200 border-t pt-4">
          <FeedbackComments feedbackId={feedback.id} />
        </div>

        {/* Metadata */}
        <div className="border-gray-200 border-t pt-4 text-gray-500 text-sm">
          <div>
            {t("feedback.submittedBy", "Submitted by")}{" "}
            {feedback.userName || t("feedback.anonymous", "Anonymous")}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default FeedbackDetailModal;
