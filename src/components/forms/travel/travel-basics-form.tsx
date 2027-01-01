import { useTranslation } from "react-i18next";
import { useAppForm } from "@/components/forms/form-context";

type TravelBasicsFormData = {
  title: string;
  notes: string;
  visibility: "PRIVATE" | "PUBLIC";
};

type TravelBasicsFormProps = {
  initialData?: TravelBasicsFormData;
  onSubmit: (data: TravelBasicsFormData) => Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
};

const TravelBasicsForm: React.FC<TravelBasicsFormProps> = ({
  initialData = { title: "", notes: "", visibility: "PRIVATE" },
  onSubmit,
  onCancel,
  loading = false,
}) => {
  const { t } = useTranslation();

  const form = useAppForm({
    defaultValues: initialData,
    onSubmit: async ({ value }) => {
      await onSubmit(value);
    },
  });

  const visibilityOptions = [
    { value: "PRIVATE", label: t("travel.visibility.private", "Private") },
    { value: "PUBLIC", label: t("travel.visibility.public", "Public") },
  ];

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            help="trip.title"
            label={t("travel.basics.title", "Title")}
            name="title"
            placeholder={t(
              "travel.basics.titlePlaceholder",
              "Enter plan title"
            )}
            required
          />
        )}
      </form.AppField>

      <form.AppField name="notes">
        {(field) => (
          <field.Textarea
            help="trip.notes"
            label={t("travel.basics.notes", "Notes")}
            name="notes"
            placeholder={t(
              "travel.basics.notesPlaceholder",
              "Add notes about your travel plan"
            )}
            rows={3}
          />
        )}
      </form.AppField>

      <form.AppField name="visibility">
        {(field) => (
          <field.Choice
            help="trip.visibility"
            label={t("travel.basics.visibility", "Visibility")}
            name="visibility"
            options={visibilityOptions}
          />
        )}
      </form.AppField>

      <div className="flex justify-end gap-3">
        {onCancel && (
          <form.CancelButton onClick={onCancel}>
            {t("common.cancel", "Cancel")}
          </form.CancelButton>
        )}
        <form.SubmitButton loading={loading}>
          {loading ? t("common.saving", "Saving...") : t("common.save", "Save")}
        </form.SubmitButton>
      </div>
    </form>
  );
};

export default TravelBasicsForm;
