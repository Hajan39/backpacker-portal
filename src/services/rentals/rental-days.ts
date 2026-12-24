/*
 * Days of a rental are plain "YYYY-MM-DD" strings at the place of the handover,
 * first and last included. They are never moved between time zones, so a change
 * to summer time cannot add or lose a day.
 */

export type Period = { first_day: string; last_day: string };

const DAY_MS = 86_400_000;

const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);

export const addDays = (day: string, count: number): string =>
  new Date(toMs(day) + count * DAY_MS).toISOString().slice(0, 10);

/** One day is a rental too: the first and the last day both count. */
export const countDays = (first: string, last: string): number =>
  Math.round((toMs(last) - toMs(first)) / DAY_MS) + 1;

/** Today for the person looking at the screen. */
export function localToday(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const date = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${date}`;
}

export const covers = (period: Period, day: string): boolean =>
  period.first_day <= day && day <= period.last_day;

export const isFree = (first: string, last: string, taken: Period[]): boolean =>
  !taken.some((p) => p.first_day <= last && p.last_day >= first);

/** In whole cents, because 3 × 10.10 is not 30.30 for a computer. */
export const rentalTotal = (pricePerDay: number, days: number): number =>
  (Math.round(pricePerDay * 100) * days) / 100;

/** "2026-12" and the like. */
export const monthOf = (day: string): string => day.slice(0, 7);

export function addMonth(month: string, count: number): string {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + count, 1))
    .toISOString()
    .slice(0, 7);
}

/** Weeks from Monday to Sunday; null for days of the months around. */
export function weeksOf(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const lead = (new Date(toMs(first)).getUTCDay() + 6) % 7;
  const length = countDays(first, addDays(`${addMonth(month, 1)}-01`, -1));
  const cells = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length }, (_, i) => addDays(first, i)),
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return Array.from({ length: cells.length / 7 }, (_, week) =>
    cells.slice(week * 7, week * 7 + 7)
  );
}

type Terms = {
  min_days: number;
  max_days: number;
  available_from: string | null;
  available_to: string | null;
};

/** What the database would refuse, said before asking it. */
export function rentalProblem(
  first: string,
  last: string,
  terms: Terms,
  taken: Period[],
  today = localToday()
): "rental_dates" | "rental_length" | "rental_taken" | null {
  if (
    !(first && last) ||
    last < first ||
    first < today ||
    (terms.available_from !== null && first < terms.available_from) ||
    (terms.available_to !== null && last > terms.available_to)
  ) {
    return "rental_dates";
  }
  const days = countDays(first, last);
  if (days < terms.min_days || days > terms.max_days) {
    return "rental_length";
  }
  return isFree(first, last, taken) ? null : "rental_taken";
}
