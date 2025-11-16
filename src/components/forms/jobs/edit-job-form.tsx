import { useAuth } from "@contexts/auth/auth-context";
import { useJobs } from "@contexts/jobs/jobs-context";
import { useUser } from "@contexts/user/user-context";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { Job, UpdateJobData } from "@/types/jobs";
import { sanitizeText } from "@/utils/sanitization";
import { useAppForm } from "../form-context";

type EditJobFormProps = {
  job: Job;
  onSuccess?: () => void;
  onCancel?: () => void;
};

const EditJobForm: React.FC<EditJobFormProps> = ({
  job,
  onSuccess,
  onCancel,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { profile } = useUser();
  const { updateJob, loading, error } = useJobs();

  const form = useAppForm({
    defaultValues: {
      title: job.title ?? "",
      location: job.location ?? "",
      company: job.company ?? "",
      salary: job.salary ?? "",
      description: job.description ?? "",
      category: job.category ?? "",
      duration: job.duration ?? "",
      accommodation: job.accommodation ?? false,
      tags: job.tags ?? [],
    } as UpdateJobData,
    onSubmit: async ({ value }) => {
      await handleSubmit(value);
    },
  });

  const handleSubmit = async (value: UpdateJobData) => {
    try {
      const sanitizedData = {
        ...value,
        title: value.title
          ? sanitizeText(value.title, { maxLength: 1000 })
          : undefined,
        location: value.location
          ? sanitizeText(value.location, { maxLength: 1000 })
          : undefined,
        company: value.company
          ? sanitizeText(value.company, { maxLength: 1000 })
          : undefined,
        salary: value.salary
          ? sanitizeText(value.salary, { maxLength: 1000 })
          : undefined,
        description: value.description
          ? sanitizeText(value.description, { maxLength: 1000 })
          : undefined,
        category: value.category
          ? sanitizeText(value.category, { maxLength: 1000 })
          : undefined,
        duration: value.duration
          ? sanitizeText(value.duration, { maxLength: 1000 })
          : undefined,
        tags: value.tags
          ? value.tags.map((tag) => sanitizeText(tag, { maxLength: 50 }))
          : undefined,
      };

      await updateJob(job.id, sanitizedData, currentUser, profile);
      onSuccess?.();
    } catch (err) {
      console.error("Error updating job:", err);
    }
  };

  const handleCancel = useCallback(() => {
    if (onCancel) {
      onCancel();
    }
  }, [onCancel]);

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
            {t("jobs.edit.title", "Edit Job Offer")}
          </h2>
          <p className="text-primary-700">
            {t("jobs.edit.description", "Update the job offer information.")}
          </p>
        </div>

        {/* Job Basics Fields */}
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

        {/* Location and Salary Fields */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <form.AppField name="location">
            {(field) => (
              <field.TextField
                label={t("jobs.create.fields.location", "Location")}
                name="location"
                placeholder={t(
                  "jobs.create.placeholders.location",
                  "e.g. Prague, Czech Republic"
                )}
                required
              />
            )}
          </form.AppField>
          <form.AppField name="salary">
            {(field) => (
              <field.TextField
                label={t("jobs.create.fields.salary", "Salary")}
                name="salary"
                placeholder={t(
                  "jobs.create.placeholders.salary",
                  "e.g. €1,200/month"
                )}
                required
              />
            )}
          </form.AppField>
        </div>

        {/* Category and Duration Fields */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <form.AppField name="category">
            {(field) => (
              <field.TextField
                label={t("jobs.create.fields.category", "Category")}
                name="category"
                placeholder={t(
                  "jobs.create.placeholders.category",
                  "e.g. Hospitality"
                )}
                required
              />
            )}
          </form.AppField>
          <form.AppField name="duration">
            {(field) => (
              <field.TextField
                label={t("jobs.create.fields.duration", "Duration")}
                name="duration"
                placeholder={t(
                  "jobs.create.placeholders.duration",
                  "e.g. 6 months"
                )}
                required
              />
            )}
          </form.AppField>
        </div>

        {/* Description Field */}
        <form.AppField name="description">
          {(field) => (
            <field.Textarea
              label={t("jobs.create.fields.description", "Description")}
              name="description"
              placeholder={t(
                "jobs.create.placeholders.description",
                "Describe the job requirements, responsibilities, and benefits..."
              )}
              required
              rows={6}
            />
          )}
        </form.AppField>

        {/* Accommodation Field */}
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

        {/* Tags Field */}
        <form.AppField name="tags">
          {(field) => (
            <field.TagsInput
              label={t("jobs.create.fields.tags", "Tags")}
              name="tags"
              placeholder={t(
                "jobs.create.placeholders.tags",
                "Add relevant tags..."
              )}
            />
          )}
        </form.AppField>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* Form Actions */}
        <div className="flex gap-3 pt-6">
          <form.CancelButton onClick={handleCancel}>
            {t("common.cancel", "Cancel")}
          </form.CancelButton>
          <form.SubmitButton loading={loading}>
            {loading
              ? t("common.saving", "Saving...")
              : t("common.save", "Save")}
          </form.SubmitButton>
        </div>
      </form>
    </div>
  );
};

export default EditJobForm;
