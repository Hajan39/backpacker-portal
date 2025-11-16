import { useAuth } from "@contexts/auth/auth-context";
import { useJobs } from "@contexts/jobs/jobs-context";
import { useUser } from "@contexts/user/user-context";
import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import type { CreateJobData } from "@/types/jobs";
import { useTranslation } from "@/utils/i18n-helpers";
import { sanitizeText } from "@/utils/sanitization";
import { ErrorMessage } from "../../common/error-message";
import { useAppForm } from "../form-context";
import JobBasicsFields from "./job-basics-fields";
import JobCategoryDurationFields from "./job-category-duration-fields";
import JobDescriptionTagsFields from "./job-description-tags-fields";
import JobLocationSalaryFields from "./job-location-salary-fields";

type CreateJobFormProps = {
  onSuccess?: () => void;
  onCancel?: () => void;
};

const CreateJobForm: React.FC<CreateJobFormProps> = ({
  onSuccess,
  onCancel,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { profile } = useUser();
  const { createJob, loading, error } = useJobs();

  const form = useAppForm({
    defaultValues: {
      title: "",
      company: "",
      salary: "",
      description: "",
      category: "OTHER",
      duration: "FULL_TIME",
      accommodation: false,
      tags: [] as string[],
    } as unknown as CreateJobData,
    onSubmit: async ({ value }) => {
      await handleSubmit(value);
    },
  });

  const handleSubmit = async (value: CreateJobData) => {
    if (!currentUser) {
      return;
    }

    try {
      const sanitizedData = {
        ...value,
        title: sanitizeText(value.title, { maxLength: 1000 }),
        location: sanitizeText(value.location, { maxLength: 1000 }),
        company: sanitizeText(value.company, { maxLength: 1000 }),
        salary: sanitizeText(value.salary, { maxLength: 1000 }),
        description: sanitizeText(value.description, { maxLength: 1000 }),
        category: sanitizeText(value.category, { maxLength: 1000 }),
        duration: sanitizeText(value.duration, { maxLength: 1000 }),
        tags:
          value.tags?.map((tag) => sanitizeText(tag, { maxLength: 50 })) || [],
      };

      await createJob(sanitizedData, currentUser, profile);
      onSuccess?.();
      navigate({ to: "/marketplace/jobs" });
    } catch (err) {
      console.error("Error creating job:", err);
    }
  };

  const handleCancel = useCallback(() => {
    if (onCancel) {
      onCancel();
    } else {
      navigate({ to: "/marketplace/jobs" });
    }
  }, [onCancel, navigate]);

  return (
    <div className="mx-auto max-w-2xl">
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
      >
        {/* Form Header */}
        <div className="mb-8">
          <h2 className="mb-2 font-bold text-2xl text-gray-900">
            {t("jobs.create.title", "Přidat novou pracovní nabídku")}
          </h2>
          <p className="text-primary-700">
            {t(
              "jobs.create.description",
              "Fill in all the necessary information about the job position."
            )}
          </p>
        </div>

        {/* Error Display */}
        {error && <ErrorMessage message={error} />}

        <JobBasicsFields />

        <JobLocationSalaryFields />

        <JobCategoryDurationFields />

        <JobDescriptionTagsFields />

        <form.AppField name="accommodation">
          {(field) => (
            <field.Checkbox
              label={t(
                "jobs.create.fields.accommodation",
                "Accommodation is included"
              )}
              name="accommodation"
            />
          )}
        </form.AppField>

        {/* Form Actions */}
        <div className="flex justify-end space-x-4 border-t pt-6">
          <form.CancelButton onClick={handleCancel}>
            {t("common.cancel", "Zrušit")}
          </form.CancelButton>
          <form.SubmitButton loading={loading}>
            {loading
              ? t("jobs.create.submitting", "Creating...")
              : t("jobs.create.submit", "Create Job Posting")}
          </form.SubmitButton>
        </div>
      </form>
    </div>
  );
};

export default CreateJobForm;
