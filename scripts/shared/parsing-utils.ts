/**
 * Shared parsing utilities for all job scrapers.
 */

import { EMPLOYMENT_MAPPING } from "./types.ts";

// Top-level regex constants for performance
// "6-month contract", "3 to 4 months fixed term" (the upper number counts).
const CONTRACT_MONTHS =
  /\b(?:\d{1,2}\s*(?:-|–|to)\s*)?(\d{1,2})\+?[\s-]*months?[\s-]+(?:fixed|contract|term|temp|temporary|seasonal|season|position|role|assignment|placement|job)\b/i;
const CONTRACT_FOR_MONTHS =
  /\b(?:contract|position|role|assignment|work|job)\s+(?:is\s+)?(?:for|of|lasts?)\s+(?:\d{1,2}\s*(?:-|–|to)\s*)?(\d{1,2})\s*months?\b/i;
const PERMANENT_ROLE =
  /\bpermanent\s+(?:role|position|job|contract|full|part|employment|opportunity)|\b(?:job type|employment type|contract type|contract)\s*:\s*permanent\b/i;
const URL_STRIP_HASH = /[?#].*$/;
const URL_STRIP_TRAILING_SLASH = /\/$/;
const TRAILING_ELLIPSIS = /\s*(?:\.{3}|…)$/;
const SITE_NAME_SUFFIX = /\s+[-|–—]\s+[^-|–—]*$/;
const SPACES = /\s+/g;
// "23,95" is a price with cents; "1,000" is a thousand.
const DECIMAL_COMMA = /,(\d{2})$/;

// Boilerplate cleanup — see cleanJobText below.
const HTML_TAG_REGEX = /<[^>]+>/g;
const SKIP_LINK_REGEX = /\bSkip to content\b/gi;
const MULTISPACE_REGEX = /[^\S\n]{2,}/g;
const EXCESS_NEWLINES_REGEX = /\n{3,}/g;

// Standardized cookie-consent sentences emitted verbatim by common consent
// plugins (Complianz / IAB TCF). They are long and unique, so removing them
// anywhere is safe and generalizes to any site using these plugins.
const CONSENT_SENTENCE_REGEXES = [
  /To provide the best experiences, we use technologies like cookies[\s\S]*?adversely affect certain features and functions\.?/gi,
  /The technical storage or access is strictly necessary[\s\S]*?electronic communications network\.?/gi,
  /The technical storage or access is necessary for the legitimate purpose of storing preferences[\s\S]*?subscriber or user\.?/gi,
  /The technical storage or access that is used exclusively for (?:anonymous )?statistical purposes\.?/gi,
  /Without a subpoena, voluntary compliance[\s\S]*?used to identify you\.?/gi,
  /The technical storage or access is required to create user profiles[\s\S]*?marketing purposes\.?/gi,
  /\bManage Consent\b/gi,
  /\bManage (?:options|services|\{?vendor_count\}? vendors)\b/gi,
  /\bRead more about these purposes\b/gi,
] as const;

const SALARY_REGEXES = [
  { regex: /(?:nzd?|\$nz)\s*([\d,]+(?:\.\d{2})?)/i, currency: "NZD" },
  { regex: /(?:aud?|\$au)\s*([\d,]+(?:\.\d{2})?)/i, currency: "AUD" },
  { regex: /(?:usd?)\s*([\d,]+(?:\.\d{2})?)/i, currency: "USD" },
  { regex: /(?:gbp|£)\s*([\d,]+(?:\.\d{2})?)/i, currency: "GBP" },
  { regex: /(?:eur|€)\s*([\d,]+(?:\.\d{2})?)/i, currency: "EUR" },
  { regex: /\$\s*([\d,]+(?:\.\d{2})?)/i, currency: "" },
  { regex: /([\d,]+(?:\.\d{2})?)\s*(?:per|p)\/?(?:hr|hour)/i, currency: "" },
  { regex: /([\d,]+(?:\.\d{2})?)\s*(?:per|p)\/?(?:wk|week)/i, currency: "" },
] as const;

/**
 * Wait between requests so the importer does not load the source site.
 */
export const randomDelay = (min = 500, max = 1500): Promise<void> => {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise((resolve) => setTimeout(resolve, delay));
};

function bucketForMonths(months: number): string {
  if (months <= 3) {
    return "1-3 months";
  }
  return months <= 6 ? "3-6 months" : "6+ months";
}

/**
 * Contract length as stated in the text: one of the app's buckets, or "" when
 * the text does not say. It never guesses: "contract" or "winter" somewhere in
 * an advert says nothing about how long the job lasts.
 */
export function detectDuration(text: string): string {
  const match = text.match(CONTRACT_MONTHS) ?? text.match(CONTRACT_FOR_MONTHS);
  if (match) {
    return bucketForMonths(Number.parseInt(match[1], 10));
  }
  return PERMANENT_ROLE.test(text) ? "permanent" : "";
}

/**
 * Detect work-hours type (FULL_TIME / PART_TIME) from text content.
 * Returns null when no signal is present (caller decides the default).
 */
export function detectEmploymentType(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [keyword, type] of Object.entries(EMPLOYMENT_MAPPING)) {
    if (lower.includes(keyword)) {
      return type;
    }
  }
  return null;
}

/**
 * Parse salary information from text.
 * Uses 8 regex patterns covering NZD, AUD, USD, GBP, EUR, generic $, per-hour, per-week.
 * @param defaultCurrency - Currency to assume when none is explicitly found in the text.
 */
export function parseSalary(
  text: string,
  defaultCurrency = "NZD"
): {
  amount: number | null;
  currency: string | null;
  frequency: string | null;
  rawText: string | null;
} {
  if (!text) {
    return { amount: null, currency: null, frequency: null, rawText: null };
  }

  const lower = text.toLowerCase();

  let amount: number | null = null;
  let currency: string | null = null;

  for (const { regex, currency: cur } of SALARY_REGEXES) {
    const match = text.match(regex);
    if (match) {
      const parsed = Number.parseFloat(
        match[1].replace(DECIMAL_COMMA, ".$1").replace(/,/g, "")
      );
      if (!Number.isFinite(parsed)) {
        continue;
      }
      amount = parsed;
      currency = cur || defaultCurrency;
      break;
    }
  }

  let frequency: string | null = null;
  if (amount) {
    if (
      lower.includes("/hr") ||
      lower.includes("per hour") ||
      lower.includes("hourly")
    ) {
      frequency = "hourly";
    } else if (
      lower.includes("/day") ||
      lower.includes("per day") ||
      lower.includes("daily")
    ) {
      frequency = "daily";
    } else if (
      lower.includes("/week") ||
      lower.includes("per week") ||
      lower.includes("weekly")
    ) {
      frequency = "weekly";
    } else if (
      lower.includes("/month") ||
      lower.includes("per month") ||
      lower.includes("monthly")
    ) {
      frequency = "monthly";
    } else if (
      lower.includes("/year") ||
      lower.includes("per annum") ||
      lower.includes("annually")
    ) {
      frequency = "yearly";
    } else {
      frequency = "hourly";
    }
  }

  return { amount, currency, frequency, rawText: text };
}

/**
 * Check if accommodation is included based on text content.
 */
export function hasAccommodation(text: string): boolean {
  const lower = text.toLowerCase();
  return [
    "accommodation provided",
    "accommodation included",
    "accom provided",
    "accom included",
    "free accommodation",
    "staff accommodation",
    "live-in",
    "live in",
    "room included",
    "housing provided",
    "housing included",
    "on-site accommodation",
  ].some((kw) => lower.includes(kw));
}

/**
 * Extract tags from job title and description.
 */
export function extractTags(title: string, description: string): string[] {
  const tags: Set<string> = new Set();
  const combined = `${title} ${description}`.toLowerCase();
  for (const kw of [
    "backpacker",
    "working holiday",
    "visa",
    "accommodation",
    "seasonal",
    "fruit picking",
    "farm",
    "hostel",
    "hotel",
    "restaurant",
    "cafe",
    "bar",
    "kitchen",
    "outdoor",
    "adventure",
    "ski",
    "snowboard",
    "beach",
    "island",
    "remote",
    "vineyard",
    "winery",
    "no experience",
    "training provided",
    "immediate start",
    "flexible",
    "part-time",
    "full-time",
    "national park",
    "ranch",
    "camp",
    "summer",
    "winter",
  ]) {
    if (new RegExp(`\\b${kw}s?\\b`).test(combined)) {
      tags.add(kw.replace(SPACES, "-"));
    }
  }
  return Array.from(tags).slice(0, 10);
}

/**
 * Strip boilerplate that leaks into a scraped job description when extraction
 * falls back to a large container (e.g. `main` / `body`): cookie-consent
 * banners, navigation bars, and language switchers.
 *
 * Strategy:
 * 1. Remove any residual HTML tags (e.g. tracking `<iframe>`s).
 * 2. If the job `title` is known, drop everything before its first occurrence —
 *    real job content always starts at or after the title, so this removes the
 *    leading cookie banner + nav + language switcher in one shot.
 * 3. Remove standardized cookie-consent sentences anywhere they appear.
 * 4. Collapse excess whitespace.
 */
export function cleanJobText(raw: string, title = ""): string {
  if (!raw) {
    return "";
  }

  let text = raw.replace(HTML_TAG_REGEX, " ");

  if (title && title.length > 5) {
    const idx = text.toLowerCase().indexOf(title.toLowerCase());
    if (idx > 0) {
      text = text.slice(idx);
    }
  }

  for (const pattern of CONSENT_SENTENCE_REGEXES) {
    text = text.replace(pattern, " ");
  }

  return text
    .replace(SKIP_LINK_REGEX, " ")
    .replace(MULTISPACE_REGEX, " ")
    .replace(EXCESS_NEWLINES_REGEX, "\n\n")
    .trim();
}

/**
 * Generate a unique external ID from a job URL and optional title.
 *
 * Resolution order:
 * 1. If `idRegex` is given and matches `url`, use `prefix + captureGroup1`.
 * 2. Otherwise slug from the last meaningful URL path segment.
 * 3. Last resort: base64 hash of the full URL.
 *
 * The `title` parameter is accepted for API compatibility but is not used
 * in the current implementation (the URL always contains enough entropy).
 */
export function makeExternalId(
  url: string,
  _title: string,
  idRegex?: RegExp,
  prefix = ""
): string {
  if (idRegex) {
    const match = url.match(idRegex);
    if (match) {
      return `${prefix}${match[1]}`;
    }
  }
  // Fallback: slug from last meaningful URL segment
  const slug =
    url
      .replace(URL_STRIP_HASH, "")
      .replace(URL_STRIP_TRAILING_SLASH, "")
      .split("/")
      .at(-1) ?? "";
  if (slug.length > 2) {
    return `${prefix}${slug}`;
  }
  // Last resort: base64 hash of URL
  return `${prefix}${Buffer.from(url).toString("base64").slice(0, 12)}`;
}

/**
 * Some sites shorten the visible heading ("Fruit Pickers Wanted In Hawk").
 * Pick the longest candidate that continues the primary title.
 */
export function pickFullTitle(primary: string, candidates: string[]): string {
  const clean = (value: string) => value.replace(SPACES, " ").trim();
  let best = clean(primary).replace(TRAILING_ELLIPSIS, "");
  const prefix = best.toLowerCase();
  for (const candidate of candidates) {
    const value = clean(candidate ?? "")
      .replace(SITE_NAME_SUFFIX, "")
      .replace(TRAILING_ELLIPSIS, "");
    if (
      prefix &&
      value.length > best.length &&
      value.length <= 250 &&
      value.toLowerCase().startsWith(prefix)
    ) {
      best = value;
    }
  }
  return best;
}
