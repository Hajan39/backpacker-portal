import { useTranslation } from "react-i18next";
import { useAppForm } from "../form-context";

const JobBasicsFields: React.FC = () => {
  const { t } = useTranslation();
  const form = useAppForm({
    defaultValues: {},
    onSubmit: async () => {
      // Not used, but required for useAppForm
    },
  });

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <form.AppField name="title">
        {(field) => (
          <field.TextField
            label={t("jobs.create.fields.title", "Job title")}
            name="title"
            placeholder={t(
              "jobs.create.placeholders.title",
              "e.g. Hotel Receptionist"
            )}
            required
          />
        )}
      </form.AppField>
      <form.AppField name="company">
        {(field) => (
          <field.TextField
            label={t("jobs.create.fields.company", "Company name")}
            name="company"
            placeholder={t(
              "jobs.create.placeholders.company",
              "e.g. Hotel Prague"
            )}
            required
          />
        )}
      </form.AppField>
    </div>
  );
};

export default JobBasicsFields;
