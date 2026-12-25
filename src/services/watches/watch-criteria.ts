import { LISTING_CATEGORIES, type ListingFilters } from "@/types/listings";
import { isJobPerk, type JobSearch } from "@/utils/job-search";
import { cleanSearchTerm } from "@/utils/postgrest";

export const MAX_WATCHES = 20;
export const MAX_TEXT = 100;
export const MAX_NAME = 60;
const MAX_PRICE = 1_000_000_000_000;

export const WATCH_KINDS = ["listing", "rental", "job", "ride"] as const;
export type WatchKind = (typeof WATCH_KINDS)[number];

/** What a saved search looks for, as the database keeps it. */
export type WatchCriteria = {
  kind: WatchKind;
  search: string | null;
  category: string | null;
  max_price: number | null;
  currency: string | null;
  /** For a ride: where from. */
  place: string | null;
  country: string | null;
  perks: string[];
  duration: string | null;
  to_place: string | null;
  date_from: string | null;
  date_to: string | null;
};

export type CriteriaInput = {
  kind: WatchKind;
  search?: string;
  category?: string;
  maxPrice?: number;
  currency?: string;
  place?: string;
  country?: string;
  perks?: string[];
  duration?: string;
  toPlace?: string;
  dateFrom?: string;
  dateTo?: string;
};

const text = (value = "", length = MAX_TEXT) =>
  value.trim().slice(0, length).trim() || null;

const thing = (input: CriteriaInput): Partial<WatchCriteria> => {
  const price = input.maxPrice ?? 0;
  const max_price = price > 0 && price <= MAX_PRICE ? price : null;
  return {
    search: text(input.search),
    category:
      Object.values<string>(LISTING_CATEGORIES).find(
        (value) => value === input.category
      ) ?? null,
    max_price,
    currency: max_price === null ? null : (input.currency ?? "CZK"),
    place: text(input.place),
  };
};

const job = (input: CriteriaInput): Partial<WatchCriteria> => ({
  search: text(input.search),
  category: text(input.category, 60),
  place: text(input.place),
  country: text(input.country),
  perks: (input.perks ?? []).filter(isJobPerk).sort(),
  duration: text(input.duration, 40),
});

const ride = (input: CriteriaInput): Partial<WatchCriteria> => {
  const [date_from, date_to] = [text(input.dateFrom), text(input.dateTo)];
  const swapped = date_from && date_to && date_from > date_to;
  return {
    place: text(input.place),
    to_place: text(input.toPlace),
    date_from: swapped ? date_to : date_from,
    date_to: swapped ? date_from : date_to,
  };
};

const FIELDS = { listing: thing, rental: thing, job, ride };

/** What the database accepts, or null when nothing is left to watch for. */
export function toWatchCriteria(input: CriteriaInput): WatchCriteria | null {
  const criteria: WatchCriteria = {
    kind: input.kind,
    search: null,
    category: null,
    max_price: null,
    currency: null,
    place: null,
    country: null,
    perks: [],
    duration: null,
    to_place: null,
    date_from: null,
    date_to: null,
    ...FIELDS[input.kind](input),
  };
  const { search, category, max_price, place, country, duration, to_place } =
    criteria;
  const asked = [
    search,
    category,
    max_price,
    place,
    country,
    duration,
    to_place,
  ];
  return asked.some((value) => value !== null) || criteria.perks.length > 0
    ? criteria
    : null;
}

/** The marketplace filters a saved search can follow; condition and lowest price are not among them. */
export function watchFromFilters(
  filters: ListingFilters,
  search: string,
  kind: "listing" | "rental" = "listing"
): WatchCriteria | null {
  return toWatchCriteria({
    kind,
    search: cleanSearchTerm(search),
    category: filters.category,
    maxPrice: filters.max_price,
    // The page shows a price without a chosen currency as CZK.
    currency: filters.currency,
    place: filters.location,
  });
}

export function watchFromJobSearch(search: JobSearch): WatchCriteria | null {
  return toWatchCriteria({
    kind: "job",
    search: cleanSearchTerm(search.q ?? ""),
    category: search.category,
    place: cleanSearchTerm(search.location ?? ""),
    country: search.country,
    perks: search.perks,
    duration: search.duration,
  });
}
