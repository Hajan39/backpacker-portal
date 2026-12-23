import { LISTING_CATEGORIES, type ListingFilters } from "@/types/listings";
import { cleanSearchTerm } from "@/utils/postgrest";

export const MAX_WATCHES = 10;
export const MAX_TEXT = 100;
const MAX_PRICE = 1_000_000_000_000;

export type WatchCriteria = {
  search: string | null;
  category: string | null;
  max_price: number | null;
  currency: string | null;
  place: string | null;
};

type CriteriaInput = {
  search?: string;
  category?: string;
  maxPrice?: number;
  currency?: string;
  place?: string;
};

const text = (value = "") => value.trim().slice(0, MAX_TEXT).trim() || null;

/** What the database accepts, or null when nothing is left to watch for. */
export function toWatchCriteria(input: CriteriaInput): WatchCriteria | null {
  const category =
    Object.values<string>(LISTING_CATEGORIES).find(
      (value) => value === input.category
    ) ?? null;
  const price = input.maxPrice ?? 0;
  const max_price = price > 0 && price <= MAX_PRICE ? price : null;
  const criteria: WatchCriteria = {
    search: text(input.search),
    category,
    max_price,
    currency: max_price === null ? null : (input.currency ?? "CZK"),
    place: text(input.place),
  };
  const { currency: _currency, ...asked } = criteria;
  return Object.values(asked).some((value) => value !== null) ? criteria : null;
}

/** The marketplace filters an alert can follow; condition and lowest price are not among them. */
export function watchFromFilters(
  filters: ListingFilters,
  search: string
): WatchCriteria | null {
  return toWatchCriteria({
    search: cleanSearchTerm(search),
    category: filters.category,
    maxPrice: filters.max_price,
    // The page shows a price without a chosen currency as CZK.
    currency: filters.currency,
    place: filters.location,
  });
}
