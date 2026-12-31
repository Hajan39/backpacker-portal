import { STAY_KINDS } from "@/services/stays/stay-form";
import type { StaySearch } from "@/services/stays/stays-service";
import {
  LISTING_CATEGORIES,
  LISTING_CONDITION,
  type ListingFilters,
} from "@/types/listings";
import { isJobPerk, type JobSearch } from "@/utils/job-search";
import { cleanSearchTerm } from "@/utils/postgrest";

export const MAX_WATCHES = 20;
export const MAX_TEXT = 100;
export const MAX_NAME = 60;
const MAX_PRICE = 1_000_000_000_000;

export const WATCH_KINDS = [
  "listing",
  "rental",
  "job",
  "ride",
  "stay",
] as const;
export type WatchKind = (typeof WATCH_KINDS)[number];

/** What a saved search looks for, as the database keeps it. */
export type WatchCriteria = {
  kind: WatchKind;
  search: string | null;
  /** For a place to stay: free or for help. */
  category: string | null;
  condition: string | null;
  min_price: number | null;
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
  condition?: string;
  minPrice?: number;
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

const price = (value = 0) => (value > 0 && value <= MAX_PRICE ? value : null);

const oneOf = (values: Record<string, string>, wanted?: string) =>
  Object.values(values).find((value) => value === wanted) ?? null;

const thing = (input: CriteriaInput): Partial<WatchCriteria> => {
  const [min_price, max_price] = [price(input.minPrice), price(input.maxPrice)];
  const swapped = min_price && max_price && min_price > max_price;
  return {
    search: text(input.search),
    category: oneOf(LISTING_CATEGORIES, input.category),
    condition: oneOf(LISTING_CONDITION, input.condition),
    min_price: swapped ? max_price : min_price,
    max_price: swapped ? min_price : max_price,
    currency: min_price || max_price ? (input.currency ?? "CZK") : null,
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

const stay = (input: CriteriaInput): Partial<WatchCriteria> => ({
  category: STAY_KINDS.find((kind) => kind === input.category) ?? null,
  place: text(input.place),
  country: text(input.country),
});

const FIELDS = { listing: thing, rental: thing, job, ride, stay };

/** What the database accepts, or null when nothing is left to watch for. */
export function toWatchCriteria(input: CriteriaInput): WatchCriteria | null {
  const criteria: WatchCriteria = {
    kind: input.kind,
    search: null,
    category: null,
    condition: null,
    min_price: null,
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
  // Days alone would be every ride there is.
  const {
    kind: _kind,
    perks,
    date_from: _from,
    date_to: _to,
    ...asked
  } = criteria;
  return Object.values(asked).some((value) => value !== null) ||
    perks.length > 0
    ? criteria
    : null;
}

/** All filters of the marketplace. */
export function watchFromFilters(
  filters: ListingFilters,
  search: string,
  kind: "listing" | "rental" = "listing"
): WatchCriteria | null {
  return toWatchCriteria({
    kind,
    search: cleanSearchTerm(search),
    category: filters.category,
    condition: filters.condition,
    minPrice: filters.min_price,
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

export const watchFromStaySearch = (search: StaySearch): WatchCriteria | null =>
  toWatchCriteria({
    kind: "stay",
    category: search.kind,
    place: cleanSearchTerm(search.town ?? ""),
    country: search.country,
  });
