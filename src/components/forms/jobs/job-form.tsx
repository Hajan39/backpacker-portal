import { useStore } from "@tanstack/react-form";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CurrencySelect } from "@/components/forms/currency-select";
import { useAppForm } from "@/components/forms/form-context";
import { refusedField, withTyped } from "@/components/forms/steps/form-step";
import { StepForm } from "@/components/forms/steps/step-form";
import { StepSummary } from "@/components/forms/steps/step-summary";
import { useFormSteps } from "@/components/forms/steps/use-form-steps";
import { WordList } from "@/components/forms/steps/word-list";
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
import { type CurrencyCode, formatPrice } from "@/utils/currency";
import { sanitizeText } from "@/utils/sanitization";
import {
  EMPTY_JOB,
  type JobField,
  type JobValues,
  jobProblems,
  jobSteps,
} from "./job-steps";

const DESCRIPTION_MAX_LENGTH = 10_000;
const FIELDS = Object.keys(EMPTY_JOB) as JobField[];

type JobFormProps = {
  initialValues?: Partial<JobValues>;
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
  /** What the server answered. The step with the field it names opens. */
  cause?: unknown;
  /** Keep what is written under this name until it is saved. */
  draftName?: string;
  /** Every step opens at once and saves. */
  editing?: boolean;
};

// Helper function to convert Job to FormData
export function jobToFormData(job: Job): Partial<JobValues> {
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
  cause,
  draftName,
  editing = false,
}: JobFormProps) {
  const { t, i18n } = useTranslation();
  const { currentUser } = useAuth();
  const draft = useDraft<JobValues>(draftName, currentUser?.id);

  const form = useAppForm({
    defaultValues: {
      ...EMPTY_JOB,
      ...initialValues,
      ...draft,
    } as JobValues,
    onSubmit: async ({ value }) => {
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
        tags: withTyped(value.tags, value.typedTag).map((tag) =>
          sanitizeText(tag, { maxLength: 50 })
        ),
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

  const frequencies = [
    { value: "hourly", label: t("jobs.frequency.hourly", "Hourly") },
    { value: "daily", label: t("jobs.frequency.daily", "Daily") },
    { value: "weekly", label: t("jobs.frequency.weekly", "Weekly") },
    { value: "monthly", label: t("jobs.frequency.monthly", "Monthly") },
    { value: "yearly", label: t("jobs.frequency.yearly", "Yearly") },
  ];
  const labelOf = (
    options: { value: string; label: string }[],
    value: string | null
  ) => options.find((option) => option.value === value)?.label;

  const values = useStore(form.store, (state) => state.values);
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const steps = useFormSteps<JobField>({
    steps: jobSteps(t, editing),
    problems: jobProblems(t, values),
    editing,
    resumed: Boolean(draft),
  });
  const categoryProblem = steps.problem("category");

  const content: Record<string, ReactNode> = {
    job: (
      <>
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              error={steps.problem("title")}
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
              error={steps.problem("company")}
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
        <form.AppField name="category">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor="job-category" required>
                {t("jobs.create.fields.category", "Category")}
              </Label>
              <Select
                onValueChange={(value) => field.handleChange(value)}
                value={field.state.value}
              >
                <SelectTrigger
                  aria-describedby={categoryProblem && "job-category-error"}
                  aria-invalid={Boolean(categoryProblem)}
                  aria-required="true"
                  className="w-full"
                  id="job-category"
                >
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
              {categoryProblem && (
                <p
                  className="text-danger text-sm"
                  id="job-category-error"
                  role="alert"
                >
                  {categoryProblem}
                </p>
              )}
            </div>
          )}
        </form.AppField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  <SelectTrigger
                    aria-describedby="job-employment_type-hint"
                    className="w-full"
                    id="job-employment_type"
                  >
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
                <p
                  className="text-muted-foreground text-sm"
                  id="job-employment_type-hint"
                >
                  {t("jobs.create.fields.googleHint")}
                </p>
              </div>
            )}
          </form.AppField>
        </div>
      </>
    ),
    pay: (
      <>
        <form.AppField name="location">
          {(field) => (
            <field.TextField
              error={steps.problem("location")}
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
                error={steps.problem("salary_amount")}
                label={t("jobs.create.fields.salaryAmount", "Salary Amount")}
                min={0}
                name="salary_amount"
                placeholder={t("jobs.create.placeholders.salary", "e.g. 1200")}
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
                    {frequencies.map((option) => (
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
        <p className="text-muted-foreground text-sm">
          {t("jobs.create.fields.googleHint")}
        </p>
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
      </>
    ),
    description: (
      <>
        <form.AppField name="description">
          {(field) => (
            <field.Textarea
              error={steps.problem("description")}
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

        <WordList
          label={t("jobs.create.fields.tags", "Tags")}
          onChange={(tags) => form.setFieldValue("tags", tags)}
          onTyped={(typed) => form.setFieldValue("typedTag", typed)}
          placeholder={t(
            "jobs.create.placeholders.tags",
            "Enter tag and confirm with Enter"
          )}
          typed={values.typedTag}
          words={values.tags}
        />
        <p className="text-muted-foreground text-xs">
          {t(
            "jobs.create.fields.tagsHelp",
            "Add relevant tags to help others find your job offer"
          )}
        </p>
      </>
    ),
    check: (
      <StepSummary
        rows={{
          job: [
            [t("jobs.create.fields.title", "Job title"), values.title],
            [t("jobs.create.fields.company", "Company name"), values.company],
            [
              t("jobs.create.fields.category", "Category"),
              labelOf(categoryOptions, values.category),
            ],
            [
              t("jobs.create.fields.duration", "Duration"),
              labelOf(durationOptions, values.duration),
            ],
            [
              t("jobs.create.fields.employmentType", "Employment type"),
              labelOf(employmentTypeOptions, values.employment_type),
            ],
          ],
          pay: [
            [t("jobs.create.fields.location", "Location"), values.location],
            [
              t("jobs.create.fields.salaryAmount", "Salary Amount"),
              Number(values.salary_amount) > 0 &&
                [
                  formatPrice(
                    Number(values.salary_amount),
                    values.salary_currency,
                    i18n.language
                  ),
                  labelOf(frequencies, values.salary_frequency),
                ].join(", "),
            ],
            [
              t(
                "jobs.create.fields.accommodation",
                "Accommodation is included"
              ),
              values.accommodation && t("steps.yes"),
            ],
          ],
          description: [
            [
              t("jobs.create.fields.description", "Job description"),
              values.description,
            ],
            [
              t("jobs.create.fields.tags", "Tags"),
              withTyped(values.tags, values.typedTag).join(", "),
            ],
          ],
        }}
        steps={steps}
      />
    ),
  };

  return (
    <StepForm
      cancelLabel={cancelLabel}
      error={error}
      errorField={refusedField(cause, FIELDS)}
      onCancel={onCancel}
      onSend={() => void form.handleSubmit()}
      sending={isSubmitting || loading}
      steps={steps}
      submitLabel={submitLabel || t("jobs.create.submit", "Create Job Posting")}
    >
      {content[steps.step.name]}
    </StepForm>
  );
}
