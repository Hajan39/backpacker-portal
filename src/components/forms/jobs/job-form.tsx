import { Briefcase, FileText, Home, MapPin, Tag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppForm } from "@/components/forms/form-context";
import { CurrencySelect } from "@/components/forms/currency-select";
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
import type { CreateJobData, Job, UpdateJobData } from "@/types/jobs";
import { sanitizeText } from "@/utils/sanitization";
import type { CurrencyCode } from "@/utils/currency";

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
}: JobFormProps) {
  const { t } = useTranslation();

  const defaultFormData: FormData = {
    title: "",
    company: "",
    location: "",
    salary_amount: null,
    salary_currency: "CZK",
    salary_frequency: "monthly",
    description: "",
    category: "OTHER",
    duration: "FULL_TIME",
    accommodation: false,
    tags: [],
  };

  const form = useAppForm({
    defaultValues: {
      ...defaultFormData,
      ...initialValues,
    } as FormData,
    onSubmit: async ({ value }) => {
      const sanitizedData = {
        title: sanitizeText(value.title, { maxLength: 1000 }),
        company: sanitizeText(value.company, { maxLength: 1000 }),
        location: sanitizeText(value.location, { maxLength: 1000 }),
        salary: value.salary_amount || 0, // Use salary_amount as salary for backward compatibility
        salary_amount: value.salary_amount,
        salary_currency: value.salary_currency,
        salary_frequency: value.salary_frequency,
        description: sanitizeText(value.description, { maxLength: 1000 }),
        category: sanitizeText(value.category, { maxLength: 1000 }),
        duration: sanitizeText(value.duration, { maxLength: 1000 }),
        accommodation: value.accommodation,
        tags:
          value.tags?.map((tag) => sanitizeText(tag, { maxLength: 50 })) || [],
      } as
        | Omit<CreateJobData, "author_id" | "created_at" | "updated_at" | "id">
        | UpdateJobData;

      await onSubmit(sanitizedData);
    },
  });

  const categoryOptions = [
    { value: "hospitality", label: "Hospitality" },
    { value: "agriculture", label: "Agriculture" },
    { value: "tourism", label: "Tourism" },
    { value: "retail", label: "Retail" },
    { value: "construction", label: "Construction" },
    { value: "healthcare", label: "Healthcare" },
    { value: "OTHER", label: t("common.other", "Other") },
  ];

  const durationOptions = [
    { value: "FULL_TIME", label: t("jobs.duration.fullTime", "Full Time") },
    { value: "PART_TIME", label: t("jobs.duration.partTime", "Part Time") },
    { value: "1-3 months", label: "1-3 months" },
    { value: "3-6 months", label: "3-6 months" },
    { value: "6+ months", label: "6+ months" },
    {
      value: "permanent",
      label: t("jobs.duration.permanent", "Permanent position"),
    },
  ];

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      {/* Error Display */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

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
                  <Label>
                    {t("jobs.create.fields.frequency", "Frequency")}
                  </Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value || ""}
                  >
                    <SelectTrigger className="w-full">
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
            <form.AppField name="category">
              {(field) => (
                <div className="space-y-2">
                  <Label>{t("jobs.create.fields.category", "Category")}</Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value}
                  >
                    <SelectTrigger className="w-full">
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
                  <Label>{t("jobs.create.fields.duration", "Duration")}</Label>
                  <Select
                    onValueChange={(value) => field.handleChange(value)}
                    value={field.state.value}
                  >
                    <SelectTrigger className="w-full">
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
                label={t("jobs.create.fields.description", "Job description")}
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
      <form.Subscribe
        selector={(state) => [state.canSubmit, state.isSubmitting]}
      >
        {([canSubmit, isSubmitting]) => (
          <div className="flex gap-3">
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
