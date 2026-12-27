import { Briefcase, FileText, Home, MapPin, Tag } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorMessage } from "@/components/common/error-message";
import { CurrencySelect } from "@/components/forms/currency-select";
import { useAppForm } from "@/components/forms/form-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/auth/auth-context";
import { useDraft, useKeepDraft } from "@/hooks/use-draft";
import type { CreateJobData, Job, UpdateJobData } from "@/types/jobs";
import {
  EMPLOYMENT_TYPES,
  JOB_CATEGORIES,
  JOB_DURATIONS,
} from "@/utils/constants";
import type { CurrencyCode } from "@/utils/currency";
import { sanitizeText } from "@/utils/sanitization";

const DESCRIPTION_MAX_LENGTH = 10_000;

type FormData = {
  title: string;
  company: string;
  location: string;
  salary_amount: number | null;
  salary_currency: string | null;
  salary_frequency: string | null;
  description: string;
  category: string;
  duration: string;
  employment_type: string | null;
  accommodation: boolean;
  tags: string[];
};

type JobFormProps = {
  initialValues?: Partial<FormData>;
  onSubmit: (
    data:
      | Omit<CreateJobData, "author_id" | "created_at" | "updated_at" | "id">
      | UpdateJobData
  ) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  error?: string | null;
  /** Keep what is written under this name until it is saved. */
  draftName?: string;
};

// Helper function to convert Job to FormData
export function jobToFormData(job: Job): Partial<FormData> {
  return {
    title: job.title ?? "",
    company: job.company ?? "",
    location: job.location ?? "",
    salary_amount: job.salary_amount ?? null,
    salary_currency: job.salary_currency ?? null,
    salary_frequency: job.salary_frequency ?? null,
    description: job.description ?? "",
    category: job.category ?? "",
    duration: job.duration ?? "",
    employment_type: job.employment_type ?? null,
    accommodation: job.accommodation ?? false,
    tags: job.tags ?? [],
  };
}

export function JobForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  cancelLabel,
  loading = false,
  error,
  draftName,
}: JobFormProps) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const draft = useDraft<FormData>(draftName, currentUser?.id);
  const [categoryMissing, setCategoryMissing] = useState(false);
  const problem = categoryMissing ? t("jobs.create.categoryRequired") : error;

  const defaultFormData: FormData = {
    title: "",
    company: "",
    location: "",
    salary_amount: null,
    salary_currency: "CZK",
    salary_frequency: "monthly",
    description: "",
    category: "",
    duration: "",
    employment_type: "FULL_TIME",
    accommodation: false,
    tags: [],
  };

  const form = useAppForm({
    defaultValues: {
      ...defaultFormData,
      ...initialValues,
      ...draft,
    } as FormData,
    onSubmit: async ({ value }) => {
      setCategoryMissing(!value.category);
      if (!value.category) {
        return;
      }
      // The number input yields strings; "" must be stored as "no salary".
      const salaryAmount = value.salary_amount
        ? Number(value.salary_amount)
        : null;
      const sanitizedData = {
        title: sanitizeText(value.title, { maxLength: 1000 }),
        company: sanitizeText(value.company, { maxLength: 1000 }),
        location: sanitizeText(value.location, { maxLength: 1000 }),
        salary: salaryAmount ?? 0, // Use salary_amount as salary for backward compatibility
        salary_amount: salaryAmount,
        salary_currency: value.salary_currency,
        salary_frequency: value.salary_frequency,
        description: sanitizeText(value.description, {
          maxLength: DESCRIPTION_MAX_LENGTH,
          allowUrls: true,
          allowEmails: true,
        }),
        category: sanitizeText(value.category, { maxLength: 1000 }),
        duration: sanitizeText(value.duration, { maxLength: 1000 }),
        employment_type: value.employment_type
          ? sanitizeText(value.employment_type, { maxLength: 50 })
          : null,
        accommodation: value.accommodation,
        tags:
          value.tags?.map((tag) => sanitizeText(tag, { maxLength: 50 })) || [],
      } as
        | Omit<CreateJobData, "author_id" | "created_at" | "updated_at" | "id">
        | UpdateJobData;

      await onSubmit(sanitizedData);
    },
  });

  useKeepDraft(form.store, draftName, currentUser?.id);

  const categoryOptions = JOB_CATEGORIES.map((c) => ({
    value: c.value,
    label: t(`jobs.categories.${c.value}`, c.label),
  }));

  const durationOptions = JOB_DURATIONS.map((d) => ({
    value: d.value,
    label: t(`jobs.durations.${d.value}`, d.label),
  }));

  const employmentTypeOptions = EMPLOYMENT_TYPES.map((e) => ({
    value: e.value,
    label: t(`jobs.employmentTypes.${e.value}`, e.label),
  }));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("jobs.create.fields.basicInfo", "Basic Information")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
        </CardContent>
      </Card>

      {/* Location and Salary */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("jobs.create.fields.locationSalary", "Location & Salary")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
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

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <form.AppField name="salary_amount">
              {(field) => (
                <field.TextField
                  label={t("jobs.create.fields.salaryAmount", "Salary Amount")}
                  min={0}
                  name="salary_amount"
                  placeholder={t(
                    "jobs.create.placeholders.salary",
                    "e.g. 1200"
                  )}
                  type="number"
                />
              )}
            </form.AppField>

            <form.AppField name="salary_currency">
              {(field) => (
                <CurrencySelect
                  label={t("jobs.create.fields.currency", "Currency")}
                  onChange={(value) => field.handleChange(value)}
                  value={field.state.value as CurrencyCode}
                />
              )}
            </form.AppField>

            <form.AppField name="salary_frequency">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="job-salary_frequency">
                    {t("jobs.create.fields.frequency", "Frequency")}
                  </Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value || ""}
                  >
                    <SelectTrigger className="w-full" id="job-salary_frequency">
                      <SelectValue
                        placeholder={t(
                          "jobs.create.placeholders.frequency",
                          "Select frequency"
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hourly">
                        {t("jobs.frequency.hourly", "Hourly")}
                      </SelectItem>
                      <SelectItem value="daily">
                        {t("jobs.frequency.daily", "Daily")}
                      </SelectItem>
                      <SelectItem value="weekly">
                        {t("jobs.frequency.weekly", "Weekly")}
                      </SelectItem>
                      <SelectItem value="monthly">
                        {t("jobs.frequency.monthly", "Monthly")}
                      </SelectItem>
                      <SelectItem value="yearly">
                        {t("jobs.frequency.yearly", "Yearly")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.AppField>
          </div>
        </CardContent>
      </Card>

      {/* Category and Duration */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("jobs.create.fields.categoryDuration", "Category & Duration")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <form.AppField
              listeners={{ onChange: () => setCategoryMissing(false) }}
              name="category"
            >
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="job-category">
                    {t("jobs.create.fields.category", "Category")}
                  </Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value}
                  >
                    <SelectTrigger className="w-full" id="job-category">
                      <SelectValue
                        placeholder={t(
                          "jobs.create.placeholders.category",
                          "Select category"
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.AppField>

            <form.AppField name="duration">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="job-duration">
                    {t("jobs.create.fields.duration", "Duration")}
                  </Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value}
                  >
                    <SelectTrigger className="w-full" id="job-duration">
                      <SelectValue
                        placeholder={t(
                          "jobs.create.placeholders.duration",
                          "Select duration"
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {durationOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.AppField>

            <form.AppField name="employment_type">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor="job-employment_type">
                    {t("jobs.create.fields.employmentType", "Employment type")}
                  </Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value ?? ""}
                  >
                    <SelectTrigger className="w-full" id="job-employment_type">
                      <SelectValue
                        placeholder={t(
                          "jobs.create.placeholders.employmentType",
                          "Select employment type"
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {employmentTypeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.AppField>
          </div>
        </CardContent>
      </Card>

      {/* Description and Tags */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("jobs.create.fields.descriptionTags", "Description & Tags")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form.AppField name="description">
            {(field) => (
              <field.Textarea
                helperText={t(
                  "jobs.create.fields.descriptionCounter",
                  "{{used}} / {{max}} characters",
                  {
                    used: field.state.value.length,
                    max: DESCRIPTION_MAX_LENGTH,
                  }
                )}
                label={t("jobs.create.fields.description", "Job description")}
                maxLength={DESCRIPTION_MAX_LENGTH}
                name="description"
                placeholder={t(
                  "jobs.create.placeholders.description",
                  "Detailed job description, requirements and benefits..."
                )}
                required
                rows={6}
              />
            )}
          </form.AppField>

          <form.AppField name="tags">
            {(field) => (
              <field.TagsInput
                label={t("jobs.create.fields.tags", "Tags")}
                name="tags"
                placeholder={t(
                  "jobs.create.placeholders.tags",
                  "Enter tag and confirm with Enter"
                )}
              />
            )}
          </form.AppField>

          <p className="text-muted-foreground text-xs">
            {t(
              "jobs.create.fields.tagsHelp",
              "Add relevant tags to help others find your job offer"
            )}
          </p>
        </CardContent>
      </Card>

      {/* Additional Options */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-primary" />
            <CardTitle>
              {t("jobs.create.fields.additionalOptions", "Additional Options")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>

      {/* Submit */}
      {problem && <ErrorMessage message={problem} />}
      <form.Subscribe
        selector={(state) => [state.canSubmit, state.isSubmitting]}
      >
        {([canSubmit, isSubmitting]) => (
          <div className="flex flex-wrap gap-3">
            {onCancel && (
              <Button
                disabled={isSubmitting || loading}
                onClick={onCancel}
                type="button"
                variant="outline"
              >
                {cancelLabel || t("common.cancel", "Cancel")}
              </Button>
            )}
            <form.SubmitButton
              disabled={!canSubmit || isSubmitting || loading}
              loading={isSubmitting || loading}
            >
              {isSubmitting || loading
                ? t("common.saving", "Saving...")
                : submitLabel || t("jobs.create.submit", "Create Job Posting")}
            </form.SubmitButton>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
