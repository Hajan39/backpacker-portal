/** Working hours in a year: 52 weeks of 40 hours. */
const HOURS_PER_YEAR = 2080;

const PERIODS = {
  hourly: "hour",
  daily: "day",
  weekly: "week",
  monthly: "month",
  yearly: "year",
} as const;

export type PayPeriod = (typeof PERIODS)[keyof typeof PERIODS];

export type JobPayInput = {
  salary_amount?: number | null;
  salary_currency?: string | null;
  salary_frequency?: string | null;
  category?: string | null;
  location?: string | null;
};

export type JobPay = {
  /** Formatted money, e.g. "A$31.25". */
  amount: string;
  period: PayPeriod | null;
  /** True when the amount is our own conversion, not the employer's figure. */
  approximate: boolean;
  /** The yearly figure the approximation came from. */
  yearly: string | null;
};

const REMOTE = /\bremote\b/i;

/** At most two decimals, and no ".00" on whole amounts. */
export function formatMoney(
  amount: number,
  currency: string,
  locale: string
): string {
  const rounded = Math.round(amount * 100) / 100;
  const digits = Number.isInteger(rounded) ? 0 : 2;
  const options = {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  };
  try {
    return new Intl.NumberFormat(locale, {
      ...options,
      style: "currency",
      currency,
    }).format(rounded);
  } catch {
    // Not an ISO currency code (imported data).
    return `${new Intl.NumberFormat(locale, options).format(rounded)} ${currency}`;
  }
}

/**
 * How to show a job's pay, or null when there is nothing trustworthy to show.
 * Yearly salaries of on-site jobs become an approximate hourly figure, which is
 * what seasonal and casual workers compare.
 */
export function getJobPay(job: JobPayInput, locale: string): JobPay | null {
  const { salary_amount: value, salary_currency: currency } = job;
  if (!(value && value > 0 && currency)) {
    return null;
  }
  const period =
    PERIODS[job.salary_frequency as keyof typeof PERIODS] ?? (null as null);
  const remote = job.category === "remote" || REMOTE.test(job.location ?? "");

  if (period === "year" && !remote) {
    return {
      amount: formatMoney(value / HOURS_PER_YEAR, currency, locale),
      period: "hour",
      approximate: true,
      yearly: formatMoney(value, currency, locale),
    };
  }
  return {
    amount: formatMoney(value, currency, locale),
    period,
    approximate: false,
    yearly: null,
  };
}
