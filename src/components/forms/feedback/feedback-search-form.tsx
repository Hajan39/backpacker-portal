import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppForm } from "@/components/forms/form-context";

type FeedbackSearchFormData = {
  searchTerm: string;
};

type FeedbackSearchFormProps = {
  initialData?: FeedbackSearchFormData;
  onSubmit: (data: FeedbackSearchFormData) => Promise<void>;
  loading?: boolean;
};

const FeedbackSearchForm: React.FC<FeedbackSearchFormProps> = ({
  initialData = { searchTerm: "" },
  onSubmit,
  loading = false,
}) => {
  const { t } = useTranslation();

  const form = useAppForm({
    defaultValues: initialData,
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  return (
    <form
      className="flex gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <div className="flex-1">
        <form.AppField name="searchTerm">
          {(field) => (
            <field.TextField
              name="searchTerm"
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void form.handleSubmit();
                }
              }}
              placeholder={t(
                "feedback.searchPlaceholder",
                "Search feedback..."
              )}
            />
          )}
        </form.AppField>
      </div>
      <form.SubmitButton loading={loading}>
        <Search aria-hidden="true" className="h-4 w-4" />
        <span className="sr-only">
          {t("feedback.searchPlaceholder", "Search feedback...")}
        </span>
      </form.SubmitButton>
    </form>
  );
};

export default FeedbackSearchForm;
