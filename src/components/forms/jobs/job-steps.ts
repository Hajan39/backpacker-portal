import type { TFunction } from "i18next";
import type { FormStep, Problems } from "@/components/forms/steps/form-step";

export type JobValues = {
  title: string;
  company: string;
  location: string;
  /** The field of the browser gives a string. */
  salary_amount: number | string | null;
  salary_currency: string | null;
  salary_frequency: string | null;
  description: string;
  category: string;
  duration: string;
  employment_type: string | null;
  accommodation: boolean;
  tags: string[];
  /** Typed, but not added yet. */
  typedTag: string;
};
export type JobField = keyof JobValues;

export const EMPTY_JOB: JobValues = {
  title: "",
  company: "",
  location: "",
  salary_amount: null,
  salary_currency: null,
  salary_frequency: null,
  description: "",
  category: "",
  duration: "",
  employment_type: "FULL_TIME",
  accommodation: false,
  tags: [],
  typedTag: "",
};

export const jobSteps = (
  t: TFunction,
  editing: boolean
): FormStep<JobField>[] => [
  {
    name: "job",
    title: t("jobs.create.fields.basicInfo", "Basic Information"),
    fields: ["title", "company", "category", "duration", "employment_type"],
  },
  {
    name: "pay",
    title: t("jobs.create.fields.locationSalary", "Location & Salary"),
    fields: [
      "location",
      "salary_amount",
      "salary_currency",
      "salary_frequency",
      "accommodation",
    ],
  },
  {
    name: "description",
    title: t("jobs.create.fields.descriptionTags", "Description & Tags"),
    fields: ["description", "tags", "typedTag"],
  },
  ...(editing ? [] : [{ name: "check", title: t("steps.check"), fields: [] }]),
];

export function jobProblems(
  t: TFunction,
  value: JobValues
): Problems<JobField> {
  const problems: Problems<JobField> = {};
  for (const field of [
    "title",
    "company",
    "location",
    "description",
  ] as const) {
    if (!value[field]) {
      problems[field] = t("steps.required");
    }
  }
  if (!value.category) {
    problems.category = t("jobs.create.categoryRequired");
  }
  const salary = Number(value.salary_amount);
  if (!(Number.isInteger(salary) && salary >= 0)) {
    problems.salary_amount = t("steps.wholeNumber");
  }
  if (salary > 0) {
    for (const field of ["salary_currency", "salary_frequency"] as const) {
      if (!value[field]) {
        problems[field] = t("steps.required");
      }
    }
  }
  return problems;
}
