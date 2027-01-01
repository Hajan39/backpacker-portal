import { useAuth } from "@contexts/auth/auth-context";
import { feedbackService } from "@services/feedback/feedback-service";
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

const TYPES: FeedbackType[] = [
  "bug",
  "feature",
  "improvement",
  "question",
  "other",
];
const CATEGORIES: FeedbackCategory[] = [
  "ui-ux",
  "performance",
  "functionality",
  "mobile",
  "accessibility",
  "internationalization",
  "security",
  "documentation",
  "other",
];
const PRIORITIES: FeedbackPriority[] = ["low", "medium", "high", "critical"];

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

        showSuccess(t("feedback.successTitle", "Feedback submitted!"));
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
      <form.AppField name="type">
        {(field) => (
          <field.Choice
            help="feedback.type"
            label={t("feedback.type", "Feedback Type")}
            name="type"
            options={TYPES.map((value) => ({
              value,
              label: t(`feedback.types.${value}`),
            }))}
          />
        )}
      </form.AppField>
      <form.AppField name="category">
        {(field) => (
          <field.Choice
            help="feedback.category"
            label={t("feedback.category", "Category")}
            name="category"
            options={CATEGORIES.map((value) => ({
              value,
              label: t(`feedback.categories.${value}`),
            }))}
          />
        )}
      </form.AppField>
      <form.AppField name="priority">
        {(field) => (
          <field.Choice
            help="feedback.priority"
            label={t("feedback.priority", "Priority")}
            name="priority"
            options={PRIORITIES.map((value) => ({
              value,
              label: t(`feedback.priorities.${value}`),
            }))}
          />
        )}
      </form.AppField>
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            help="feedback.title"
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
      <form.AppField name="description">
        {(field) => (
          <field.Textarea
            help="feedback.description"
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
