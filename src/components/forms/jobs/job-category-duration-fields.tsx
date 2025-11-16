import { useTranslation } from "react-i18next";
import { useAppForm } from "../form-context";

const JobCategoryDurationFields: React.FC = () => {
  const { t } = useTranslation();
  const form = useAppForm({
    defaultValues: {},
    onSubmit: async () => {
      // Not used, but required for useAppForm
    },
  });

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <form.AppField name="category">
        {(field) => (
          <field.Select
            label={t("jobs.create.fields.category", "Category")}
            name="category"
            options={[
              {
                value: "",
                label: t(
                  "jobs.create.placeholders.category",
                  "Select category"
                ),
              },
              { value: "hospitality", label: "Hospitality" },
              { value: "agriculture", label: "Agriculture" },
              { value: "tourism", label: "Tourism" },
              { value: "retail", label: "Retail" },
              { value: "construction", label: "Construction" },
              { value: "healthcare", label: "Healthcare" },
            ]}
            required
          />
        )}
      </form.AppField>
      <form.AppField name="duration">
        {(field) => (
          <field.Select
            label={t("jobs.create.fields.duration", "Duration")}
            name="duration"
            options={[
              {
                value: "",
                label: t(
                  "jobs.create.placeholders.duration",
                  "Select duration"
                ),
              },
              { value: "1-3 months", label: "1-3 months" },
              { value: "3-6 months", label: "3-6 months" },
              { value: "6+ months", label: "6+ months" },
              { value: "permanent", label: "Permanent position" },
            ]}
            required
          />
        )}
      </form.AppField>
    </div>
  );
};

export default JobCategoryDurationFields;
