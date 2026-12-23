/** "AU$840" or "CAN$187.75" the way the reader's language writes it. */
export function formatMoney(amount: number, currency: string, locale?: string) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    // Whole amounts without ".00".
    ...(Number.isInteger(amount) ? { minimumFractionDigits: 0 } : {}),
  }).format(amount);
}

/** A plain calendar date ("2026-12-22"): the same day in every time zone. */
export function formatDay(day: string, locale?: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(locale, {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatPercent(rate: number, locale?: string) {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(rate);
}

export function countryName(code: string, locale?: string) {
  return (
    new Intl.DisplayNames(locale ? [locale] : [], { type: "region" }).of(
      code
    ) ?? code
  );
}
