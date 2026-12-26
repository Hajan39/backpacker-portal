import { useAuth } from "@contexts/auth/auth-context";
import { feedbackService } from "@services/feedback/feedback-service";
import { Bug, MessageSquare, Plus, Settings, Star } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppForm } from "@/components/forms/form-context";
import type {
  FeedbackCategory,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackType,
} from "@/types/feedback";
import { showError, showSuccess } from "@/utils/toast";

type FeedbackFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

const FeedbackForm: React.FC<FeedbackFormProps> = ({ onSuccess, onCancel }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useAppForm({
    defaultValues: {
      type: "bug" as FeedbackType,
      category: "ui-ux" as FeedbackCategory,
      priority: "medium" as FeedbackPriority,
      title: "",
      description: "",
      tags: [] as string[],
    },
    onSubmit: async ({ value }) => {
      if (!currentUser) {
        showError(
          t("auth.required", "Authentication required"),
          t("feedback.authRequired", "Please sign in to submit feedback")
        );
        return;
      }

      setLoading(true);
      try {
        await feedbackService.submitFeedback({
          user_id: currentUser.id,
          status: "submitted" as FeedbackStatus,
          attachments: null,
          url: null,
          user_agent: null,
          ...value,
        });

        showSuccess(
          t("feedback.successTitle", "Feedback submitted!"),
          t(
            "feedback.successMessage",
            "Thank you for helping improve BackpackerPortal!"
          )
        );
        // Reset form after successful submission
        form.reset();
        onSuccess?.();
      } catch (err) {
        console.error(err);
        showError(
          t("feedback.submitError", "Failed to submit feedback"),
          t("common.tryAgain", "Please try again")
        );
      } finally {
        setLoading(false);
      }
    },
  });

  const getTypeIcon = (type: FeedbackType) => {
    if (type === "bug") {
      return <Bug className="h-5 w-5 shrink-0" />;
    }
    if (type === "feature") {
      return <Star className="h-5 w-5 shrink-0" />;
    }
    if (type === "improvement") {
      return <Settings className="h-5 w-5 shrink-0" />;
    }
    if (type === "question") {
      return <MessageSquare className="h-5 w-5 shrink-0" />;
    }
    return <Plus className="h-5 w-5 shrink-0" />;
  };

  const getTypeLabel = (type: FeedbackType) => {
    if (type === "bug") {
      return t("feedback.types.bug", "Bug Report");
    }
    if (type === "feature") {
      return t("feedback.types.feature", "Feature Request");
    }
    if (type === "improvement") {
      return t("feedback.types.improvement", "Improvement");
    }
    if (type === "question") {
      return t("feedback.types.question", "Question");
    }
    return t("feedback.types.other", "Other");
  };

  const getCategoryLabel = (category: FeedbackCategory) => {
    if (category === "ui-ux") {
      return t("feedback.categories.ui-ux", "UI/UX");
    }
    if (category === "performance") {
      return t("feedback.categories.performance", "Performance");
    }
    if (category === "functionality") {
      return t("feedback.categories.functionality", "Functionality");
    }
    if (category === "mobile") {
      return t("feedback.categories.mobile", "Mobile");
    }
    if (category === "accessibility") {
      return t("feedback.categories.accessibility", "Accessibility");
    }
    if (category === "internationalization") {
      return t(
        "feedback.categories.internationalization",
        "Internationalization"
      );
    }
    if (category === "security") {
      return t("feedback.categories.security", "Security");
    }
    if (category === "documentation") {
      return t("feedback.categories.documentation", "Documentation");
    }
    return t("feedback.categories.other", "Other");
  };

  const getPriorityLabel = (priority: FeedbackPriority) => {
    if (priority === "low") {
      return t("feedback.priorities.low", "Low");
    }
    if (priority === "medium") {
      return t("feedback.priorities.medium", "Medium");
    }
    if (priority === "high") {
      return t("feedback.priorities.high", "High");
    }
    if (priority === "critical") {
      return t("feedback.priorities.critical", "Critical");
    }
    return priority;
  };

  const getPriorityColor = (priority: FeedbackPriority) => {
    if (priority === "low") {
      return "bg-success-soft text-success";
    }
    if (priority === "medium") {
      return "bg-warning-soft text-warning";
    }
    if (priority === "high") {
      return "bg-warning-soft text-warning";
    }
    if (priority === "critical") {
      return "bg-danger-soft text-danger";
    }
    return "bg-muted text-foreground";
  };

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <p className="text-muted-foreground text-sm">
        {t(
          "feedback.visibility",
          "Other members can see and vote on your feedback. Security reports stay private."
        )}
      </p>

      {/* Feedback Type */}
      <form.AppField name="type">
        {(field) => (
          <div>
            <div className="mb-3 block font-medium text-foreground text-sm">
              {t("feedback.type", "Feedback Type")}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  "bug",
                  "feature",
                  "improvement",
                  "question",
                  "other",
                ] as FeedbackType[]
              ).map((type) => (
                <button
                  className={`flex items-center gap-2 rounded-lg border p-3 transition-colors ${
                    field.state.value === type
                      ? "border-primary bg-primary-soft text-primary shadow-sm"
                      : "border-primary-line hover:border-primary-line hover:bg-primary-soft"
                  }`}
                  key={type}
                  onClick={() => field.handleChange(type)}
                  type="button"
                >
                  {getTypeIcon(type)}
                  <span className="wrap-anywhere min-w-0 hyphens-auto font-medium text-sm">
                    {getTypeLabel(type)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </form.AppField>

      {/* Category */}
      <form.AppField name="category">
        {(field) => (
          <field.Select
            label={t("feedback.category", "Category")}
            name="category"
            options={(
              [
                "ui-ux",
                "performance",
                "functionality",
                "mobile",
                "accessibility",
                "internationalization",
                "security",
                "documentation",
                "other",
              ] as FeedbackCategory[]
            ).map((category) => ({
              value: category,
              label: getCategoryLabel(category),
            }))}
          />
        )}
      </form.AppField>

      {/* Priority */}
      <form.AppField name="priority">
        {(field) => (
          <div>
            <div className="mb-2 block font-medium text-foreground text-sm">
              {t("feedback.priority", "Priority")}
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                ["low", "medium", "high", "critical"] as FeedbackPriority[]
              ).map((priority) => (
                <button
                  className={`rounded-lg border px-4 py-2 transition-colors ${
                    field.state.value === priority
                      ? "border-primary bg-primary-soft text-primary shadow-sm"
                      : "border-primary-line hover:border-primary-line hover:bg-primary-soft"
                  }`}
                  key={priority}
                  onClick={() => field.handleChange(priority)}
                  type="button"
                >
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-1 font-medium text-xs ${getPriorityColor(priority)}`}
                  >
                    {getPriorityLabel(priority)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </form.AppField>

      {/* Title */}
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            label={t("feedback.title", "Title")}
            name="title"
            placeholder={t(
              "feedback.titlePlaceholder",
              "Brief description of your feedback"
            )}
            required
          />
        )}
      </form.AppField>

      {/* Description */}
      <form.AppField name="description">
        {(field) => (
          <field.Textarea
            label={t("feedback.description", "Description")}
            name="description"
            placeholder={t(
              "feedback.descriptionPlaceholder",
              "Detailed description of your feedback, including steps to reproduce if it's a bug report"
            )}
            required
            rows={6}
          />
        )}
      </form.AppField>

      {/* Tags */}
      <form.AppField name="tags">
        {(field) => (
          <field.TagsInput
            label={t("feedback.tags", "Tags")}
            name="tags"
            placeholder={t("feedback.tagsPlaceholder", "Add tags...")}
          />
        )}
      </form.AppField>
      <div className="mt-1 text-muted-foreground text-sm">
        {t(
          "feedback.tagsHelp",
          "Add relevant tags to help categorize your feedback"
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-3 pt-4">
        {onCancel && (
          <form.CancelButton onClick={onCancel}>
            {t("common.cancel", "Cancel")}
          </form.CancelButton>
        )}
        <form.SubmitButton loading={loading}>
          {loading
            ? t("feedback.submitting", "Submitting...")
            : t("feedback.submit", "Submit Feedback")}
        </form.SubmitButton>
      </div>
    </form>
  );
};

export default FeedbackForm;
