import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { FormSteps } from "./use-form-steps";

/** What it is called and what was filled in. Nothing leaves the row out. */
export type SummaryRow = [label: string, value: ReactNode];

type StepSummaryProps<Field extends string> = {
  steps: FormSteps<Field>;
  /** By the name of the step. */
  rows: Record<string, SummaryRow[]>;
};

/** What was filled in, with a way back to each step. */
export function StepSummary<Field extends string>({
  steps,
  rows,
}: StepSummaryProps<Field>) {
  const { t } = useTranslation();
  return (
    <div className="divide-y divide-border">
      {steps.steps.slice(0, -1).map(({ name, title }, index) => (
        <section className="py-3 first:pt-0 last:pb-0" key={name}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium text-foreground">{title}</h3>
            <Button
              aria-label={`${t("common.edit", "Edit")}: ${title}`}
              onClick={() => steps.go(index)}
              type="button"
              variant="ghost"
            >
              {t("common.edit", "Edit")}
            </Button>
          </div>
          <dl className="space-y-1.5 text-sm">
            {rows[name]
              ?.filter(([, value]) => value)
              .map(([label, value]) => (
                <div
                  className="grid gap-x-4 sm:grid-cols-[--spacing(44)_1fr]"
                  key={label}
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="wrap-anywhere line-clamp-4 whitespace-pre-line text-foreground">
                    {value}
                  </dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
