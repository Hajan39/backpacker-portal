const DAY_MS = 86_400_000;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30;
const DAYS_PER_YEAR = 365;
const COUNTRY_CODE = /^[A-Z]{2}$/;
const REGIONAL_INDICATOR_OFFSET = 127_397;

/** Countries offered when the facet counts are unavailable. */
export const COMMON_COUNTRIES = [
  "NZ",
  "US",
  "CA",
  "AU",
  "GB",
  "ZA",
  "IE",
] as const;

export function countryFlag(code: string | null | undefined): string {
  if (!(code && COUNTRY_CODE.test(code))) {
    return "";
  }
  return String.fromCodePoint(
    ...[...code].map((char) => char.charCodeAt(0) + REGIONAL_INDICATOR_OFFSET)
  );
}

export function countryName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function relativeParts(days: number): [number, Intl.RelativeTimeFormatUnit] {
  if (days < DAYS_PER_WEEK) {
    return [days, "day"];
  }
  if (days < DAYS_PER_MONTH) {
    return [Math.floor(days / DAYS_PER_WEEK), "week"];
  }
  if (days < DAYS_PER_YEAR) {
    return [Math.floor(days / DAYS_PER_MONTH), "month"];
  }
  return [Math.floor(days / DAYS_PER_YEAR), "year"];
}

/** "today", "3 days ago" in the given language; null for unusable dates. */
export function relativeDate(
  iso: string | null | undefined,
  locale: string,
  now = Date.now()
): string | null {
  const time = iso ? Date.parse(iso) : Number.NaN;
  if (Number.isNaN(time)) {
    return null;
  }
  const days = Math.max(0, Math.floor((now - time) / DAY_MS));
  const [value, unit] = relativeParts(days);
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
    value === 0 ? 0 : -value,
    unit
  );
}

const SOURCE_NAMES: Record<string, string> = {
  adzuna: "Adzuna",
  anyworkanywhere: "Anywork Anywhere",
  backdoorjobs: "Backdoor Jobs",
  backpackerboard: "Backpacker Board",
  coolworks: "CoolWorks",
  eslcafe: "Dave's ESL Cafe",
  remoteok: "Remote OK",
  seasonworkers: "SeasonWorkers",
};

export function sourceName(source: string | null | undefined): string | null {
  if (!source) {
    return null;
  }
  return SOURCE_NAMES[source.toLowerCase()] ?? humanize(source);
}

/** "full_time" -> "Full time"; used when a value has no translation. */
export function humanize(value: string): string {
  const text = value.replace(/[_-]/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const GUIDE_SLUGS: Record<string, string> = {
  AU: "australia",
  NZ: "new-zealand",
  CA: "canada",
  GB: "united-kingdom",
  IE: "ireland",
  JP: "japan",
};

export const guideHref = (slug: string): string =>
  `/guides/working-holiday-${slug}`;

export type TextBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

const BULLET = /^\s*(?:[-*•·–‣◦]|\d{1,2}[.)])\s+/;
const INLINE_BULLET = /[ \t]*•[ \t]*/g;
const LINE_BREAK = /\r?\n/;
const TRUNCATED = /(?:…|\.\.\.)\s*$/;

/** Sources often cut descriptions short and mark it with an ellipsis. */
export const isTruncated = (text: string): boolean => TRUNCATED.test(text);

/** Plain text to paragraphs and bullet lists. */
export function textBlocks(text: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  let open = false;
  for (const line of text.replace(INLINE_BULLET, "\n• ").split(LINE_BREAK)) {
    if (!line.trim()) {
      open = false;
      continue;
    }
    const last = blocks.at(-1);
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "").trim();
      if (last?.type === "list") {
        last.items.push(item);
      } else {
        blocks.push({ type: "list", items: [item] });
      }
    } else if (open && last?.type === "paragraph") {
      last.text += `\n${line.trim()}`;
    } else {
      blocks.push({ type: "paragraph", text: line.trim() });
    }
    open = true;
  }
  return blocks;
}
