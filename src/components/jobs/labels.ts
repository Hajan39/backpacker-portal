import type { TFunction } from "i18next";
import type { JobPerk } from "@/types/jobs";
import { humanize } from "@/utils/job-format";
import type { JobPay } from "@/utils/job-pay";

const PERK_FALLBACKS: Record<JobPerk, string> = {
  accommodation: "Accommodation included",
  meals: "Meals included",
  no_experience: "No experience",
  seasonal: "Seasonal",
  working_holiday: "Working holiday",
  visa_sponsorship: "Visa sponsorship",
  ski: "Ski & winter",
  summer: "Summer",
  immediate_start: "Starts now",
};

export const perkLabel = (t: TFunction, perk: JobPerk): string =>
  t(`jobs.perks.${perk}`, PERK_FALLBACKS[perk]);

export const categoryLabel = (t: TFunction, category: string): string =>
  t(`jobs.categories.${category}`, humanize(category));

/** "≈ A$31.25 / hour" */
export function payLabel(t: TFunction, pay: JobPay): string {
  const amount = pay.approximate ? `≈ ${pay.amount}` : pay.amount;
  return pay.period
    ? `${amount} / ${t(`jobs.pay.period.${pay.period}`, pay.period)}`
    : amount;
}
