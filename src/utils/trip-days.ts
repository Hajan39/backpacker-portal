const DAY_MS = 86_400_000;

/** How many days a trip takes, the first and the last one included. */
export function tripDays(
  start?: string | null,
  end?: string | null
): number | null {
  if (!(start && end)) {
    return null;
  }
  const days = Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS) + 1;
  return days > 0 ? days : null;
}
