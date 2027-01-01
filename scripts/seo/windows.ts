const DAY_MS = 86_400_000;
/** Google finishes the numbers of a day after two or three days. */
const DELAY_DAYS = 3;
const WINDOW_DAYS = 28;

const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/**
 * The days every source asks about: the last four weeks, the four before to compare,
 * and a week more, should a run be missed.
 */
export function windowsFrom(started: Date) {
  const before = (days: number) =>
    dayOf(started.getTime() - (DELAY_DAYS + days) * DAY_MS);
  return {
    from: before(2 * WINDOW_DAYS + 6),
    beforeFrom: before(2 * WINDOW_DAYS - 1),
    beforeTo: before(WINDOW_DAYS),
    nowFrom: before(WINDOW_DAYS - 1),
    to: before(0),
  };
}
