/*
 * Dates of stays and rides are local to the place: plain "YYYY-MM-DD" strings
 * that are never moved between time zones.
 */

/**
 * The date that has not ended yet anywhere on earth, like the database
 * function earliest_today().
 */
export function earliestToday(now = Date.now()): string {
  return new Date(now - 12 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** The day `months` later; the end of the month when that day does not exist. */
export function addMonths(day: string, months: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  // A year typed with five digits is no date; the form says so itself.
  if (Number.isNaN(date.getTime())) {
    return day;
  }
  const dayOfMonth = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + months);
  if (date.getUTCDate() !== dayOfMonth) {
    date.setUTCDate(0);
  }
  return date.toISOString().slice(0, 10);
}

export function formatDay(day: string, language?: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(language, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Without the year, where there is little room. */
export function formatShortDay(day: string, language?: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(language, {
    day: "numeric",
    month: "numeric",
    timeZone: "UTC",
  });
}
