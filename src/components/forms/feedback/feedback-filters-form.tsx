import { useTranslation } from "react-i18next";
import { useAppForm } from "@/components/forms/form-context";
import type { FeedbackFilters } from "@/types/feedback";

type FeedbackFiltersFormProps = {
  initialData?: FeedbackFilters;
  onSubmit: (data: FeedbackFilters) => void;
  onReset?: () => void;
};

const FeedbackFiltersForm: React.FC<FeedbackFiltersFormProps> = ({
  initialData = {},
  onSubmit,
  onReset,
}) => {
  const { t } = useTranslation();

  const form = useAppForm({
    defaultValues: initialData,
    onSubmit: ({ value }) => {
      onSubmit(value);
    },
  });

  const typeOptions = [
    { value: "", label: t("common.all", "All") },
    { value: "bug", label: t("feedback.types.bug", "Bug Report") },
    { value: "feature", label: t("feedback.types.feature", "Feature Request") },
    {
      value: "improvement",
      label: t("feedback.types.improvement", "Improvement"),
    },
    { value: "question", label: t("feedback.types.question", "Question") },
    { value: "other", label: t("feedback.types.other", "Other") },
  ];

  const categoryOptions = [
    { value: "", label: t("common.all", "All") },
    { value: "ui-ux", label: t("feedback.categories.ui-ux", "UI/UX") },
    {
      value: "performance",
      label: t("feedback.categories.performance", "Performance"),
    },
    {
      value: "functionality",
      label: t("feedback.categories.functionality", "Functionality"),
    },
    { value: "mobile", label: t("feedback.categories.mobile", "Mobile") },
    {
      value: "accessibility",
      label: t("feedback.categories.accessibility", "Accessibility"),
    },
    {
      value: "internationalization",
      label: t(
        "feedback.categories.internationalization",
        "Internationalization"
      ),
    },
    { value: "security", label: t("feedback.categories.security", "Security") },
    {
      value: "documentation",
      label: t("feedback.categories.documentation", "Documentation"),
    },
    { value: "other", label: t("feedback.categories.other", "Other") },
  ];

  const priorityOptions = [
    { value: "", label: t("common.all", "All") },
    { value: "low", label: t("feedback.priorities.low", "Low") },
    { value: "medium", label: t("feedback.priorities.medium", "Medium") },
    { value: "high", label: t("feedback.priorities.high", "High") },
    { value: "critical", label: t("feedback.priorities.critical", "Critical") },
  ];

  const statusOptions = [
    { value: "", label: t("common.all", "All") },
    { value: "submitted", label: t("feedback.status.submitted", "Submitted") },
    {
      value: "under-review",
      label: t("feedback.status.under_review", "Under Review"),
    },
    { value: "planned", label: t("feedback.status.planned", "Planned") },
    {
      value: "in-progress",
      label: t("feedback.status.in_progress", "In Progress"),
    },
    { value: "testing", label: t("feedback.status.testing", "Testing") },
    { value: "completed", label: t("feedback.status.completed", "Completed") },
    { value: "rejected", label: t("feedback.status.rejected", "Rejected") },
    { value: "duplicate", label: t("feedback.status.duplicate", "Duplicate") },
  ];

  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <div className="grid gap-4 md:grid-cols-4">
          <form.AppField name="type">
            {(field) => (
              <field.Select
                label={t("feedback.type", "Type")}
                name="type"
                options={typeOptions}
              />
            )}
          </form.AppField>
          <form.AppField name="category">
            {(field) => (
              <field.Select
                label={t("feedback.category", "Category")}
                name="category"
                options={categoryOptions}
              />
            )}
          </form.AppField>
          <form.AppField name="priority">
            {(field) => (
              <field.Select
                label={t("feedback.priority", "Priority")}
                name="priority"
                options={priorityOptions}
              />
            )}
          </form.AppField>
          <form.AppField name="status">
            {(field) => (
              <field.Select
                label={t("feedback.statusLabel", "Status")}
                name="status"
                options={statusOptions}
              />
            )}
          </form.AppField>
        </div>

        <div className="mt-4 flex justify-end gap-3">
          {onReset && (
            <form.CancelButton onClick={onReset}>
              {t("common.clearFilters", "Clear Filters")}
            </form.CancelButton>
          )}
          <form.SubmitButton>{t("common.apply", "Apply")}</form.SubmitButton>
        </div>
      </form>
    </div>
  );
};

export default FeedbackFiltersForm;
