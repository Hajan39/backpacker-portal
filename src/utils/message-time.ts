const DAY = 86_400_000;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const daysAgo = (date: Date, now: Date) =>
  Math.round((startOfDay(now) - startOfDay(date)) / DAY);

export const clock = (date: Date, language?: string): string =>
  date.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });

/** Above the messages of one day: today, yesterday, or the date. */
export function dayTitle(date: Date, language?: string, now = new Date()) {
  const ago = daysAgo(date, now);
  if (ago === 0 || ago === 1) {
    const text = new Intl.RelativeTimeFormat(language, {
      numeric: "auto",
    }).format(-ago, "day");
    return text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
  }
  return date.toLocaleDateString(language, {
    weekday: "short",
    day: "numeric",
    month: "long",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
}

/** In the list of conversations, as short as it can be. */
export function shortTime(date: Date, language?: string, now = new Date()) {
  const ago = daysAgo(date, now);
  if (ago <= 0) {
    return clock(date, language);
  }
  if (ago < 7) {
    return date.toLocaleDateString(language, { weekday: "short" });
  }
  return date.toLocaleDateString(language, {
    day: "numeric",
    month: "numeric",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
}

const TOGETHER_MS = 5 * 60_000;

type Sent = { sender_id: string; created_at?: string | null };

/** Messages one person wrote in a row look like one block with one time. */
export function areTogether(a: Sent | undefined, b: Sent | undefined): boolean {
  if (!(a?.created_at && b?.created_at) || a.sender_id !== b.sender_id) {
    return false;
  }
  const [first, second] = [new Date(a.created_at), new Date(b.created_at)];
  return (
    startOfDay(first) === startOfDay(second) &&
    second.getTime() - first.getTime() < TOGETHER_MS
  );
}
