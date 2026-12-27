import { trackStep } from "@/services/analytics/steps";
import { deliverNotifications } from "@/services/notifications/notifications-service";
import { isFeatureEnabled } from "@/settings/features";
import { supabase } from "@/settings/supabase";
import type { TablesUpdate } from "@/types/database.types";
import type {
  CreateListingData,
  Listing,
  ListingFilters,
  ListingLocation,
  ListingLocationInsert,
  ListingOffer,
  ListingOfferWithListing,
  ListingQueryOptions,
  ListingRental,
  ListingSale,
  ListingStats,
  ListingTransfer,
  ListingVehicleDetails,
  ListingVehicleDetailsInsert,
  ListingWithDetails,
  ListingWithOwner,
  UpdateListingData,
} from "@/types/listings";
import { AuthorizationError } from "@/utils/auth-utils";
import { cleanSearchTerm } from "@/utils/postgrest";
import {
  fetchOne,
  handleNetworkError,
  pickDefined,
} from "@/utils/supabase-helpers";

/**
 * Listings Service - Universal marketplace listings (vehicles, gear, electronics, etc.)
 */

// =====================================================
// PRIVATE HELPERS
// =====================================================

/**
 * Resolve the currently authenticated user's id from the Supabase session.
 * Throws AuthorizationError when there is no active session.
 *
 * Offers and transfers are sensitive (they move ownership and money), so every
 * mutation derives the actor from the session here rather than trusting an id
 * passed by the caller. This is defense-in-depth on top of RLS, and is required
 * for column-level rules RLS cannot express (e.g. only the buyer may set
 * `buyer_confirmed`).
 */
async function requireSessionUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new AuthorizationError("Authentication required");
  }
  return data.user.id;
}

/** Assert the session user is one of the allowed participants. */
function assertParticipant(
  sessionUserId: string,
  allowedIds: Array<string | null | undefined>,
  entity: string
): void {
  if (!allowedIds.includes(sessionUserId)) {
    throw new AuthorizationError(
      `You do not have permission to access this ${entity}`
    );
  }
}

// Related rows are embedded in the list query (one request, not 3 per listing).
const LISTING_SELECT =
  "*, listing_vehicle_details(*), listing_sales(*), listing_locations(*), listing_promotions(starts_at, ends_at)";

const PROMOTED_SELECT =
  "*, listing_vehicle_details(*), listing_sales(*), listing_locations(*), listing_promotions!inner(starts_at, ends_at)";
const PROMOTED_PLACES = 3;

const RENT_SELECT = `${LISTING_SELECT}, listing_rentals!inner(*)` as const;

// Batch size when scanning for listings that match client-side filters.
const FILTER_SCAN_BATCH = 200;

type ListingRow = Listing & {
  listing_vehicle_details?:
    | ListingVehicleDetails
    | ListingVehicleDetails[]
    | null;
  listing_sales?: ListingSale[] | null;
  listing_locations?: ListingLocation[] | null;
  listing_rentals?: ListingRental | null;
  listing_promotions?: { starts_at: string; ends_at: string }[] | null;
};

/**
 * Turn a listing row with embedded relations into the ListingWithDetails shape.
 * @param activeSaleOnly - when true picks the active sale; when false the latest sale regardless of status
 */
function toListingWithDetails(
  row: ListingRow,
  activeSaleOnly = true
): ListingWithDetails {
  const {
    listing_vehicle_details: vehicle,
    listing_sales: sales,
    listing_locations: rawLocations,
    listing_rentals: rental,
    listing_promotions: promotions,
    ...listing
  } = row;
  const result: ListingWithDetails = { ...listing };
  if (rental) {
    result.rental = rental;
  }
  // The owner also gets promotions that are over.
  const now = Date.now();
  result.promoted_until =
    promotions?.find(
      ({ starts_at, ends_at }) =>
        Date.parse(starts_at) <= now && Date.parse(ends_at) > now
    )?.ends_at ?? null;

  if (listing.category === "vehicle") {
    result.vehicle_details =
      (Array.isArray(vehicle) ? vehicle[0] : vehicle) || null;
  }

  const newestFirst = [...(sales ?? [])].sort((a, b) =>
    (b.created_at ?? "").localeCompare(a.created_at ?? "")
  );
  result.sale =
    (activeSaleOnly
      ? newestFirst.find((sale) => sale.status === "active")
      : newestFirst[0]) ?? null;

  // Primary location first
  const locations = [...(rawLocations ?? [])].sort(
    (a, b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary))
  );
  result.locations = locations;
  result.primary_location = locations[0] || null;

  return result;
}

async function findActiveSaleId(listingId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("listing_sales")
    .select("id")
    .eq("listing_id", listingId)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to look up sale: ${error.message}`);
  }
  return data?.id ?? null;
}

/**
 * Replace a listing's locations. New rows are inserted before the old ones are
 * removed, so a failed insert loses nothing.
 */
async function replaceLocations(
  listingId: string,
  locations: ListingLocationInsert[]
): Promise<void> {
  const { data: previous, error: lookupError } = await supabase
    .from("listing_locations")
    .select("id")
    .eq("listing_id", listingId);

  if (lookupError) {
    throw new Error(`Failed to update locations: ${lookupError.message}`);
  }

  if (locations.length > 0) {
    const { error } = await supabase
      .from("listing_locations")
      .insert(locations.map((loc) => ({ ...loc, listing_id: listingId })));

    if (error) {
      throw new Error(`Failed to update locations: ${error.message}`);
    }
  }

  const previousIds = (previous ?? []).map((loc) => loc.id);
  if (previousIds.length > 0) {
    const { error } = await supabase
      .from("listing_locations")
      .delete()
      .in("id", previousIds);

    if (error) {
      throw new Error(`Failed to update locations: ${error.message}`);
    }
  }
}

// =====================================================
// CREATE
// =====================================================

export async function createListing(
  data: CreateListingData,
  userId: string
): Promise<ListingWithDetails> {
  // Start transaction by creating the main listing
  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .insert({
      owner_id: userId,
      title: data.title,
      description: data.description,
      category: data.category,
      condition: data.condition,
      photos: data.photos,
      status: data.status || "owned",
      seller_business: data.seller_business,
    })
    .select()
    .single();

  if (listingError) {
    throw new Error(`Failed to create listing: ${listingError.message}`);
  }

  // Add vehicle details if category is vehicle
  if (data.category === "vehicle" && data.vehicle_details) {
    const { error: vehicleError } = await supabase
      .from("listing_vehicle_details")
      .insert({
        listing_id: listing.id,
        ...data.vehicle_details,
      });

    if (vehicleError) {
      // Rollback: delete the listing
      await supabase.from("listings").delete().eq("id", listing.id);
      throw new Error(`Failed to add vehicle details: ${vehicleError.message}`);
    }
  }

  // Add sale information if provided
  if (data.sale) {
    const { error: saleError } = await supabase.from("listing_sales").insert({
      listing_id: listing.id,
      ...data.sale,
    });

    if (saleError) {
      // Rollback: delete the listing
      await supabase.from("listings").delete().eq("id", listing.id);
      throw new Error(`Failed to add sale information: ${saleError.message}`);
    }
  }

  // Add locations if provided
  if (data.locations && data.locations.length > 0) {
    const locations = data.locations.map((loc) => ({
      listing_id: listing.id,
      ...loc,
    }));

    const { error: locationsError } = await supabase
      .from("listing_locations")
      .insert(locations);

    if (locationsError) {
      // Rollback: delete the listing
      await supabase.from("listings").delete().eq("id", listing.id);
      throw new Error(`Failed to add locations: ${locationsError.message}`);
    }
  }

  trackStep("listing_created", {
    category: data.category,
    for_sale: data.status === "for_sale",
  });

  // Members watching for something like this are told soon.
  if (data.status === "for_sale" && isFeatureEnabled("watches")) {
    deliverNotifications();
  }

  // Fetch and return the complete listing with details
  return getListingWithDetails(listing.id);
}

// =====================================================
// READ
// =====================================================

export function getListingById(listingId: string): Promise<Listing | null> {
  return fetchOne<Listing>("listings", listingId);
}

/** The VIN is nobody else's business: only the owner may read it. */
async function withOwnVin(
  listing: ListingWithDetails
): Promise<ListingWithDetails> {
  if (!listing.vehicle_details) {
    return listing;
  }
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== listing.owner_id) {
    return listing;
  }
  const { data: own } = await supabase
    .from("listing_vins")
    .select("vin")
    .eq("listing_id", listing.id)
    .maybeSingle();
  return own
    ? {
        ...listing,
        vehicle_details: { ...listing.vehicle_details, vin: own.vin },
      }
    : listing;
}

export async function getListingWithDetails(
  listingId: string
): Promise<ListingWithDetails> {
  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("id", listingId)
    .single();

  if (listingError) {
    throw new Error(`Failed to fetch listing: ${listingError.message}`);
  }

  return withOwnVin(toListingWithDetails(listing));
}

/** The listings the visitor may see, in any order. */
export async function getListingsByIds(
  ids: string[]
): Promise<ListingWithDetails[]> {
  if (ids.length === 0) {
    return [];
  }
  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .in("id", ids);
  if (error) {
    throw new Error(`Failed to fetch listings: ${error.message}`);
  }
  return data.map((row) => toListingWithDetails(row));
}

/** Null when there is no such listing, or not for this visitor. */
export async function getListingWithOwner(
  listingId: string
): Promise<ListingWithOwner | null> {
  const row = await fetchOne<Parameters<typeof toListingWithDetails>[0]>(
    "listings",
    listingId,
    LISTING_SELECT
  );
  if (!row) {
    return null;
  }
  const listing = await withOwnVin(toListingWithDetails(row));

  // Fetch owner info (maybeSingle: returns null instead of error when not found)
  const { data: owner } = await supabase
    .from("users")
    .select("id, name, display_name, profile_picture")
    .eq("id", listing.owner_id)
    .maybeSingle();

  return {
    ...listing,
    owner: owner ?? null,
  };
}

type ListingCheck = (listing: ListingWithDetails) => boolean;

/** Filters on related tables, which are applied after fetching. */
function buildClientChecks(options?: ListingQueryOptions): ListingCheck[] {
  const checks: ListingCheck[] = [];
  const filters = options?.filters ?? {};
  const {
    min_price: minPrice,
    max_price: maxPrice,
    currency,
    make,
    min_year: minYear,
    max_year: maxYear,
    min_mileage: minMileage,
    max_mileage: maxMileage,
  } = filters;
  const model = filters.model?.toLowerCase();
  const location = filters.location?.toLowerCase();
  const priceOf = (l: ListingWithDetails) =>
    options?.forRent ? l.rental?.price_per_day : l.sale?.price;

  if (minPrice !== undefined) {
    checks.push((l) => (priceOf(l) ?? Number.NEGATIVE_INFINITY) >= minPrice);
  }
  if (maxPrice !== undefined) {
    checks.push((l) => (priceOf(l) ?? Number.POSITIVE_INFINITY) <= maxPrice);
  }
  if (currency) {
    checks.push(
      (l) => (options?.forRent ? l.rental : l.sale)?.currency === currency
    );
  }
  if (make) {
    checks.push((l) => l.vehicle_details?.make === make);
  }
  if (model) {
    checks.push((l) =>
      Boolean(l.vehicle_details?.model.toLowerCase().includes(model))
    );
  }
  if (minYear) {
    checks.push((l) =>
      Boolean(l.vehicle_details && l.vehicle_details.year >= minYear)
    );
  }
  if (maxYear) {
    checks.push((l) =>
      Boolean(l.vehicle_details && l.vehicle_details.year <= maxYear)
    );
  }
  if (minMileage) {
    checks.push((l) => {
      const km = l.vehicle_details?.mileage_km;
      return Boolean(km && km >= minMileage);
    });
  }
  if (maxMileage) {
    checks.push((l) => {
      const km = l.vehicle_details?.mileage_km;
      return Boolean(km && km <= maxMileage);
    });
  }
  if (location) {
    checks.push((l) =>
      [l.primary_location?.city, l.primary_location?.country].some((part) =>
        part?.toLowerCase().includes(location)
      )
    );
  }
  if (options?.mapBounds) {
    const { north, south, east, west } = options.mapBounds;
    checks.push((l) => {
      const lat = l.primary_location?.latitude;
      const lng = l.primary_location?.longitude;
      if (lat === null || lat === undefined) {
        return false;
      }
      if (lng === null || lng === undefined) {
        return false;
      }
      return lat >= south && lat <= north && lng >= west && lng <= east;
    });
  }

  return checks;
}

async function fetchActiveListings(
  options: ListingQueryOptions | undefined,
  range: { from: number; to: number } | null
): Promise<ListingWithDetails[]> {
  // Only the lending catalogue asks for the terms of lending, so the
  // marketplace does not depend on that table.
  const source = supabase.from("listings");
  const onSale = () =>
    options?.promoted
      ? source
          .select(PROMOTED_SELECT)
          .eq("status", "for_sale")
          .gt("listing_promotions.ends_at", new Date().toISOString())
      : source.select(LISTING_SELECT).eq("status", "for_sale");
  let query = options?.forRent
    ? source
        .select(RENT_SELECT)
        .eq("listing_rentals.active", true)
        .in("status", ["owned", "for_sale"])
        .neq("category", "vehicle")
    : onSale();

  const { category, condition, search } = options?.filters ?? {};
  if (category) {
    query = query.eq("category", category);
  }
  if (condition) {
    query = query.eq("condition", condition);
  }
  const term = cleanSearchTerm(search ?? "");
  if (term) {
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }

  // Apply sorting
  if (options?.sort) {
    const { by, order } = options.sort;
    query = query.order(by, { ascending: order === "asc" });
  } else {
    // Default: newest first
    query = query.order("created_at", { ascending: false });
  }

  if (range) {
    // The same time must not move an advert to another page.
    query = query.order("id").range(range.from, range.to);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch listings: ${error.message}`);
  }

  return (data || []).map((row) => toListingWithDetails(row));
}

export async function getActiveListings(
  options?: ListingQueryOptions
): Promise<ListingWithDetails[]> {
  try {
    const checks = buildClientChecks(options);
    const matches: ListingCheck = (listing) =>
      checks.every((check) => check(listing));
    const { limit = 20, offset = 0 } = options?.pagination ?? {};

    // Paid promotion does not change the order: it has its own place.
    if (options?.pagination && checks.length > 0) {
      // Here offset/limit count *matching* listings: scan batches until the
      // page is full or the source is exhausted, so a short page really does
      // mean there is nothing more.
      const wanted = offset + limit;
      const matched: ListingWithDetails[] = [];
      let from = 0;
      let exhausted = false;
      while (matched.length < wanted && !exhausted) {
        const batch = await fetchActiveListings(options, {
          from,
          to: from + FILTER_SCAN_BATCH - 1,
        });
        matched.push(...batch.filter(matches));
        exhausted = batch.length < FILTER_SCAN_BATCH;
        from += FILTER_SCAN_BATCH;
      }
      return matched.slice(offset, wanted);
    }
    const range = options?.pagination
      ? { from: offset, to: offset + limit - 1 }
      : null;
    return (await fetchActiveListings(options, range)).filter(matches);
  } catch (error) {
    handleNetworkError("Failed to fetch listings", error);
  }
}

/** A few of the adverts whose sellers paid; which ones changes each time. */
export async function getPromotedListings(
  filters: ListingFilters
): Promise<ListingWithDetails[]> {
  const all = (await getActiveListings({ filters, promoted: true })).filter(
    ({ promoted_until }) => promoted_until
  );
  return all
    .map((listing) => ({ listing, turn: Math.random() }))
    .sort((a, b) => a.turn - b.turn)
    .slice(0, PROMOTED_PLACES)
    .map(({ listing }) => listing);
}

export async function getMyListings(
  userId: string
): Promise<ListingWithDetails[]> {
  try {
    const sessionUserId = await requireSessionUserId();
    if (userId !== sessionUserId) {
      throw new AuthorizationError("You can only view your own listings");
    }

    const { data: listings, error } = await supabase
      .from("listings")
      .select(LISTING_SELECT)
      .eq("owner_id", userId)
      .neq("status", "deleted")
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch user listings: ${error.message}`);
    }

    // Use the latest sale, not active-only
    return (listings || []).map((row) => toListingWithDetails(row, false));
  } catch (error) {
    handleNetworkError("Failed to fetch user listings", error);
  }
}

// =====================================================
// UPDATE
// =====================================================

export async function updateListing(
  listingId: string,
  data: UpdateListingData
): Promise<ListingWithDetails> {
  // Update main listing — only send defined scalar fields
  const {
    vehicle_details: _vd,
    sale: _s,
    locations: _locs,
    ...scalarFields
  } = data as UpdateListingData & {
    vehicle_details?: unknown;
    sale?: unknown;
    locations?: unknown;
  };
  const listingData = pickDefined(scalarFields as Record<string, unknown>);

  const { error: listingError } = await supabase
    .from("listings")
    .update(listingData as TablesUpdate<"listings">)
    .eq("id", listingId);

  if (listingError) {
    throw new Error(`Failed to update listing: ${listingError.message}`);
  }

  // Update vehicle details if provided, creating them when the listing was
  // only now switched to the vehicle category.
  if (data.vehicle_details) {
    const { data: existing, error: lookupError } = await supabase
      .from("listing_vehicle_details")
      .select("listing_id")
      .eq("listing_id", listingId)
      .maybeSingle();

    if (lookupError) {
      throw new Error(
        `Failed to update vehicle details: ${lookupError.message}`
      );
    }

    const { error: vehicleError } = existing
      ? await supabase
          .from("listing_vehicle_details")
          .update(data.vehicle_details)
          .eq("listing_id", listingId)
      : await supabase.from("listing_vehicle_details").insert({
          ...(data.vehicle_details as ListingVehicleDetailsInsert),
          listing_id: listingId,
        });

    if (vehicleError) {
      throw new Error(
        `Failed to update vehicle details: ${vehicleError.message}`
      );
    }
  }

  // Update sale if provided
  if (data.sale) {
    const saleId = await findActiveSaleId(listingId);
    if (saleId) {
      const { error: saleError } = await supabase
        .from("listing_sales")
        .update(data.sale)
        .eq("id", saleId);

      if (saleError) {
        throw new Error(`Failed to update sale: ${saleError.message}`);
      }
    }
  }

  // Update locations if provided
  if (data.locations) {
    await replaceLocations(listingId, data.locations);
  }

  return getListingWithDetails(listingId);
}

export async function publishListing(
  listingId: string,
  saleData: { price: number; currency?: string }
): Promise<void> {
  const sale = {
    price: saleData.price,
    currency: saleData.currency || "CZK",
    status: "active",
  };

  // Create or update the sale first, so a listing never goes on sale priceless
  const saleId = await findActiveSaleId(listingId);
  const { error: saleError } = saleId
    ? await supabase.from("listing_sales").update(sale).eq("id", saleId)
    : await supabase
        .from("listing_sales")
        .insert({ ...sale, listing_id: listingId });

  if (saleError) {
    throw new Error(`Failed to publish listing: ${saleError.message}`);
  }

  const { error: listingError } = await supabase
    .from("listings")
    .update({ status: "for_sale" })
    .eq("id", listingId);

  if (listingError) {
    throw new Error(`Failed to publish listing: ${listingError.message}`);
  }
  if (isFeatureEnabled("watches")) {
    deliverNotifications();
  }
}

export async function unpublishListing(listingId: string): Promise<void> {
  // Update listing status
  const { error: listingError } = await supabase
    .from("listings")
    .update({ status: "owned" })
    .eq("id", listingId);

  if (listingError) {
    throw new Error(`Failed to unpublish listing: ${listingError.message}`);
  }

  // Deactivate sale
  const { error: saleError } = await supabase
    .from("listing_sales")
    .update({ status: "cancelled" })
    .eq("listing_id", listingId)
    .eq("status", "active");

  if (saleError) {
    throw new Error(`Failed to unpublish listing: ${saleError.message}`);
  }
}

// =====================================================
// DELETE
// =====================================================

export async function deleteListing(listingId: string): Promise<void> {
  const { error } = await supabase
    .from("listings")
    .update({ status: "deleted" })
    .eq("id", listingId);

  if (error) {
    throw new Error(`Failed to delete listing: ${error.message}`);
  }
}

// =====================================================
// OFFERS
// =====================================================

export async function createOffer(
  listingId: string,
  buyerId: string,
  offeredPrice: number,
  currency: string,
  message?: string
): Promise<ListingOffer> {
  const sessionUserId = await requireSessionUserId();
  // The buyer is always the authenticated user — never a caller-supplied id.
  if (buyerId !== sessionUserId) {
    throw new AuthorizationError("You can only make offers as yourself");
  }

  // You cannot make an offer on your own listing.
  const { data: listing } = await supabase
    .from("listings")
    .select("owner_id")
    .eq("id", listingId)
    .single();
  if (listing?.owner_id === sessionUserId) {
    throw new AuthorizationError(
      "You cannot make an offer on your own listing"
    );
  }

  const { data: offer, error } = await supabase
    .from("listing_offers")
    .insert({
      listing_id: listingId,
      buyer_id: sessionUserId,
      offered_price: offeredPrice,
      currency,
      message,
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create offer: ${error.message}`);
  }
  trackStep("offer_made");

  deliverNotifications();
  return offer;
}

export async function getListingOffers(
  listingId: string
): Promise<ListingOffer[]> {
  const sessionUserId = await requireSessionUserId();
  // Only the listing owner may read the offers made on their listing.
  const { data: listing } = await supabase
    .from("listings")
    .select("owner_id")
    .eq("id", listingId)
    .single();
  assertParticipant(sessionUserId, [listing?.owner_id], "listing's offers");

  const { data: offers, error } = await supabase
    .from("listing_offers")
    .select("*")
    .eq("listing_id", listingId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch offers: ${error.message}`);
  }

  return offers || [];
}

/**
 * The signed-in buyer's own offer on a listing: the pending/accepted one if
 * there is one, otherwise the most recent.
 */
export async function getMyOfferForListing(
  listingId: string
): Promise<ListingOffer | null> {
  const sessionUserId = await requireSessionUserId();
  const { data, error } = await supabase
    .from("listing_offers")
    .select("*")
    .eq("listing_id", listingId)
    .eq("buyer_id", sessionUserId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch your offer: ${error.message}`);
  }

  const open = data?.find(
    (offer) => offer.status === "pending" || offer.status === "accepted"
  );
  return open ?? data?.[0] ?? null;
}

/** Change the price or message of the buyer's own still-pending offer. */
export async function updateOffer(
  offerId: string,
  offeredPrice: number,
  currency: string,
  message?: string
): Promise<ListingOffer> {
  const sessionUserId = await requireSessionUserId();
  const { data, error } = await supabase
    .from("listing_offers")
    .update({
      offered_price: offeredPrice,
      currency,
      message: message ?? null,
      read_by_seller: false,
    })
    .eq("id", offerId)
    .eq("buyer_id", sessionUserId)
    .eq("status", "pending")
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update offer: ${error.message}`);
  }

  deliverNotifications();
  return data;
}

export async function getMyOffers(
  buyerId: string
): Promise<ListingOfferWithListing[]> {
  const sessionUserId = await requireSessionUserId();
  if (buyerId !== sessionUserId) {
    throw new AuthorizationError("You can only view your own offers");
  }

  const { data: offers, error } = await supabase
    .from("listing_offers")
    .select(
      `
      *,
      listing:listings (
        id,
        title,
        status,
        category,
        photos,
        owner:owner_id (
          id,
          name,
          display_name,
          profile_picture
        ),
        sale:listing_sales (
          price,
          currency
        )
      )
    `
    )
    .eq("buyer_id", buyerId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch my offers: ${error.message}`);
  }

  return (offers as ListingOfferWithListing[]) || [];
}

/**
 * Accept an offer at the price shown to the caller and start the handover.
 * The seller accepts the buyer's price, the buyer the seller's counter-offer.
 * The database checks who may do it and does it in one step.
 */
export async function acceptOffer(
  offerId: string,
  price: number,
  currency: string | null
): Promise<void> {
  await requireSessionUserId();
  const { error } = await supabase.rpc("accept_offer", {
    p_offer_id: offerId,
    p_price: price,
    p_currency: currency ?? undefined,
  });

  if (error) {
    throw new Error(`Failed to accept offer: ${error.message}`);
  }
  deliverNotifications();
}

/** The seller answers a pending offer with another price. */
export async function suggestPrice(
  offer: Pick<ListingOffer, "id" | "currency">,
  price: number,
  message?: string
): Promise<void> {
  await requireSessionUserId();
  // The buyer may have switched to another currency in the meantime.
  const { error } = await supabase
    .from("listing_offers")
    .update({ counter_price: price, counter_message: message || null })
    .match({ id: offer.id, currency: offer.currency })
    .select("id")
    .single();

  if (error) {
    throw new Error(`Failed to suggest a price: ${error.message}`);
  }
  deliverNotifications();
}

/** The buyer takes a pending offer back. */
export async function withdrawOffer(offerId: string): Promise<void> {
  await requireSessionUserId();
  const { error } = await supabase
    .from("listing_offers")
    .update({ status: "withdrawn" })
    .eq("id", offerId)
    .select("id")
    .single();

  if (error) {
    throw new Error(`Failed to withdraw offer: ${error.message}`);
  }
  deliverNotifications();
}

export async function rejectOffer(offerId: string): Promise<void> {
  const sessionUserId = await requireSessionUserId();
  // Only the listing's owner (the seller) may reject an offer.
  const { data: offer } = await supabase
    .from("listing_offers")
    .select("listing:listings(owner_id)")
    .eq("id", offerId)
    .single();
  assertParticipant(
    sessionUserId,
    [(offer?.listing as { owner_id?: string } | null)?.owner_id],
    "offer"
  );

  const { error } = await supabase
    .from("listing_offers")
    .update({ status: "rejected" })
    .eq("id", offerId);

  if (error) {
    throw new Error(`Failed to reject offer: ${error.message}`);
  }
  deliverNotifications();
}

// =====================================================
// TRANSFERS
// =====================================================

export async function getTransfer(
  transferId: string
): Promise<ListingTransfer | null> {
  const transfer = await fetchOne<ListingTransfer>(
    "listing_transfers",
    transferId
  );
  if (transfer) {
    const sessionUserId = await requireSessionUserId();
    assertParticipant(
      sessionUserId,
      [transfer.buyer_id, transfer.seller_id],
      "transfer"
    );
  }
  return transfer;
}

export async function getListingTransfer(
  listingId: string
): Promise<ListingTransfer | null> {
  const { data, error } = await supabase
    .from("listing_transfers")
    .select("*")
    .eq("listing_id", listingId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch transfer: ${error.message}`);
  }

  // Only the buyer or seller may view a transfer.
  const sessionUserId = await requireSessionUserId();
  assertParticipant(
    sessionUserId,
    [data?.buyer_id, data?.seller_id],
    "transfer"
  );

  return data;
}

export async function getMyTransfers(
  userId: string
): Promise<ListingTransfer[]> {
  const sessionUserId = await requireSessionUserId();
  if (userId !== sessionUserId) {
    throw new AuthorizationError("You can only view your own transfers");
  }

  const { data, error } = await supabase
    .from("listing_transfers")
    .select("*")
    .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch transfers: ${error.message}`);
  }

  return data || [];
}

export async function confirmTransferAsBuyer(
  transferId: string
): Promise<void> {
  const sessionUserId = await requireSessionUserId();
  // getTransfer enforces participant access; then require the BUYER role so a
  // seller can never fake the buyer's confirmation (and vice versa).
  const transfer = await getTransfer(transferId);
  if (!transfer) {
    throw new Error("Transfer not found");
  }
  if (transfer.buyer_id !== sessionUserId) {
    throw new AuthorizationError("Only the buyer can confirm as the buyer");
  }

  const { error } = await supabase
    .from("listing_transfers")
    .update({ buyer_confirmed: true })
    .eq("id", transferId);

  if (error) {
    throw new Error(`Failed to confirm transfer: ${error.message}`);
  }

  // Buyer just confirmed — complete only if the seller already had.
  if (transfer.seller_confirmed) {
    await completeTransfer(transferId);
  }
  deliverNotifications();
}

export async function confirmTransferAsSeller(
  transferId: string
): Promise<void> {
  const sessionUserId = await requireSessionUserId();
  const transfer = await getTransfer(transferId);
  if (!transfer) {
    throw new Error("Transfer not found");
  }
  if (transfer.seller_id !== sessionUserId) {
    throw new AuthorizationError("Only the seller can confirm as the seller");
  }

  const { error } = await supabase
    .from("listing_transfers")
    .update({ seller_confirmed: true })
    .eq("id", transferId);

  if (error) {
    throw new Error(`Failed to confirm transfer: ${error.message}`);
  }

  // Seller just confirmed — complete only if the buyer already had.
  if (transfer.buyer_confirmed) {
    await completeTransfer(transferId);
  }
  deliverNotifications();
}

export async function completeTransfer(transferId: string): Promise<void> {
  const transfer = await getTransfer(transferId);
  if (!transfer) {
    throw new Error("Transfer not found");
  }

  const bothConfirmed =
    transfer.buyer_confirmed === true && transfer.seller_confirmed === true;
  if (!bothConfirmed) {
    throw new Error("Both parties must confirm before completing transfer");
  }

  // Update transfer status. Moving the listing to the buyer and marking it
  // sold is done by the database when a transfer completes, not by the client.
  const { error } = await supabase
    .from("listing_transfers")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", transferId);

  if (error) {
    throw new Error(`Failed to complete transfer: ${error.message}`);
  }
}

export async function cancelTransfer(transferId: string): Promise<void> {
  const transfer = await getTransfer(transferId);
  if (!transfer) {
    throw new Error("Transfer not found");
  }

  // Update transfer status
  const { error } = await supabase
    .from("listing_transfers")
    .update({ status: "cancelled" })
    .eq("id", transferId);

  if (error) {
    throw new Error(`Failed to cancel transfer: ${error.message}`);
  }

  // The database puts the listing back on sale.
  deliverNotifications();
}

// =====================================================
// HELPERS
// =====================================================

export async function getListingStats(userId: string): Promise<ListingStats> {
  const sessionUserId = await requireSessionUserId();
  if (userId !== sessionUserId) {
    throw new AuthorizationError("You can only view your own listing stats");
  }

  const { data: listings, error } = await supabase
    .from("listings")
    .select("status")
    .eq("owner_id", userId);

  if (error) {
    throw new Error(`Failed to fetch listing stats: ${error.message}`);
  }

  const stats: ListingStats = {
    total: listings?.length || 0,
    owned: 0,
    for_sale: 0,
    pending_transfer: 0,
    sold: 0,
  };

  for (const listing of listings || []) {
    switch (listing.status) {
      case "owned":
        stats.owned += 1;
        break;
      case "for_sale":
        stats.for_sale += 1;
        break;
      case "pending_transfer":
        stats.pending_transfer += 1;
        break;
      case "sold":
        stats.sold += 1;
        break;
      default:
        // Unknown status - ignore
        break;
    }
  }

  return stats;
}
