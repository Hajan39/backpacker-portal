/**
 * Read-only access to adverts of members that everybody sees on the website:
 * things for sale and things to borrow. Row level security decides what comes
 * back; who the owner is and where exactly a thing lies is never asked for.
 */
import {
  cleanTerm,
  escapeMarkdown,
  plainText,
  restRequest,
  SITE,
} from "./_jobs.js";

export const LISTING_CATEGORIES = [
  "vehicle",
  "camping_gear",
  "electronics",
  "clothing",
  "tools",
  "sports",
  "books",
  "other",
];
export const LISTING_KINDS = ["sale", "rental"] as const;
export type ListingKind = (typeof LISTING_KINDS)[number];

type Money = { currency: string | null };
type Place = { city: string | null; country: string | null };
type ListingRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  condition: string | null;
  created_at: string | null;
  updated_at: string | null;
  listing_locations: Place[] | null;
  listing_promotions?: { ends_at: string }[] | null;
  listing_sales?: (Money & { price: number })[] | null;
  listing_rentals?: Money & {
    price_per_day: number;
    deposit: number;
    min_days: number;
    max_days: number;
  };
};
export type ListingQuery = {
  kind: ListingKind;
  q?: string;
  place?: string;
  category?: string;
  limit: number;
  offset: number;
};

const COLUMNS = "id,title,description,category,condition,created_at,updated_at";
const PLACE = "city,country";

export function buildListingParams(query: ListingQuery): URLSearchParams {
  const place = cleanTerm(query.place);
  const rental = query.kind === "rental";
  const params = new URLSearchParams({
    select: [
      COLUMNS,
      `listing_locations${place ? "!inner" : ""}(${PLACE})`,
      rental
        ? "listing_rentals!inner(price_per_day,deposit,currency,min_days,max_days)"
        : "listing_sales!inner(price,currency),listing_promotions(ends_at)",
    ].join(","),
    order: "created_at.desc,id",
    limit: String(query.limit),
    offset: String(query.offset),
  });
  if (rental) {
    params.set("listing_rentals.active", "is.true");
    params.set("status", "in.(owned,for_sale)");
    params.append("category", "neq.vehicle");
  } else {
    params.set("listing_sales.status", "eq.active");
    params.set("status", "eq.for_sale");
  }
  if (query.category) {
    params.append("category", `eq.${query.category}`);
  }
  const words = cleanTerm(query.q).split(" ").filter(Boolean).slice(0, 6);
  if (words.length > 0) {
    const clauses = words.map(
      (w) => `or(title.ilike.*${w}*,description.ilike.*${w}*)`
    );
    params.set("and", `(${clauses.join(",")})`);
  }
  if (place) {
    params.set(
      "listing_locations.or",
      `(city.ilike.*${place}*,country.ilike.*${place}*)`
    );
  }
  return params;
}

const day = (value: string | null) => value?.slice(0, 10) ?? null;

export function publicListing(row: ListingRow, kind: ListingKind) {
  const [place] = row.listing_locations ?? [];
  const [sale] = row.listing_sales ?? [];
  const rent = row.listing_rentals;
  const [promotion] = row.listing_promotions ?? [];
  return {
    id: row.id,
    kind,
    title: row.title,
    category: row.category,
    condition: row.condition,
    place: [place?.city, place?.country].filter(Boolean).join(", ") || null,
    price: rent?.price_per_day ?? sale?.price ?? null,
    priceUnit: rent ? "day" : "total",
    currency: (rent ?? sale)?.currency ?? null,
    ...(rent
      ? {
          deposit: rent.deposit,
          minDays: rent.min_days,
          maxDays: rent.max_days,
        }
      : {}),
    // Paid promotion is said openly and does not change the order of results.
    isSponsored: Boolean(promotion),
    promotionType: promotion ? "boost" : null,
    promotionExpiresAt: promotion?.ends_at ?? null,
    published: day(row.created_at),
    updated: day(row.updated_at),
    description: plainText(row.description, 300),
    url: `${SITE}/marketplace/listings/${row.id}`,
  };
}
export type PublicListing = ReturnType<typeof publicListing>;

export async function findListings(
  query: ListingQuery
): Promise<{ listings: PublicListing[]; total: number }> {
  const res = await restRequest(`listings?${buildListingParams(query)}`);
  if (!res.ok) {
    throw new Error(`Listing search failed: HTTP ${res.status}`);
  }
  const rows = (await res.json()) as ListingRow[];
  const total = Number(res.headers.get("content-range")?.split("/")[1]);
  return {
    listings: rows.map((row) => publicListing(row, query.kind)),
    total: Number.isFinite(total) ? total : rows.length,
  };
}

export function listingMarkdown(listing: PublicListing): string {
  const price =
    listing.price === null
      ? null
      : `${listing.price} ${listing.currency ?? ""}${listing.priceUnit === "day" ? " per day" : ""}`;
  const facts = [
    price,
    listing.place,
    listing.category,
    listing.isSponsored
      ? "promoted (paid or earned by inviting friends)"
      : null,
    listing.published ? `published ${listing.published}` : null,
  ]
    .filter((v): v is string => Boolean(v))
    .map(escapeMarkdown)
    .join(" · ");
  return `- [${escapeMarkdown(listing.title)}](${listing.url})\n  ${facts}`;
}
