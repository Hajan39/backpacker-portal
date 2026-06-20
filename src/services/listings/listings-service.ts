import { supabase } from "../../settings/supabase";
import type {
  CreateListingData,
  Listing,
  ListingOffer,
  ListingOfferWithListing,
  ListingQueryOptions,
  ListingStats,
  ListingTransfer,
  ListingTransferNotification,
  ListingWithDetails,
  ListingWithOwner,
  UpdateListingData,
} from "../../types/listings";

/**
 * Listings Service - Universal marketplace listings (vehicles, gear, electronics, etc.)
 */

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

  // Fetch and return the complete listing with details
  return getListingWithDetails(listing.id);
}

// =====================================================
// READ
// =====================================================

export async function getListingById(
  listingId: string
): Promise<Listing | null> {
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("id", listingId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch listing: ${error.message}`);
  }

  return data;
}

export async function getListingWithDetails(
  listingId: string
): Promise<ListingWithDetails> {
  // Fetch main listing
  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("*")
    .eq("id", listingId)
    .single();

  if (listingError) {
    throw new Error(`Failed to fetch listing: ${listingError.message}`);
  }

  const result: ListingWithDetails = { ...listing };

  // Fetch vehicle details if category is vehicle
  if (listing.category === "vehicle") {
    const { data: vehicleDetails } = await supabase
      .from("listing_vehicle_details")
      .select("*")
      .eq("listing_id", listingId)
      .single();

    result.vehicle_details = vehicleDetails || null;
  }

  // Fetch active sale
  const { data: sale } = await supabase
    .from("listing_sales")
    .select("*")
    .eq("listing_id", listingId)
    .eq("status", "active")
    .single();

  result.sale = sale || null;

  // Fetch locations
  const { data: locations } = await supabase
    .from("listing_locations")
    .select("*")
    .eq("listing_id", listingId)
    .order("is_primary", { ascending: false });

  result.locations = locations || [];
  result.primary_location =
    locations?.find((loc) => loc.is_primary) || locations?.[0] || null;

  return result;
}

export async function getListingWithOwner(
  listingId: string
): Promise<ListingWithOwner> {
  const listing = await getListingWithDetails(listingId);

  // Fetch owner info (maybeSingle: returns null instead of error when not found)
  const { data: owner } = await supabase
    .from("users")
    .select("id, name, email, profile_picture")
    .eq("id", listing.owner_id)
    .maybeSingle();

  return {
    ...listing,
    owner: owner ?? null,
  };
}

export async function getActiveListings(
  options?: ListingQueryOptions
): Promise<ListingWithDetails[]> {
  try {
    let query = supabase
      .from("listings")
      .select(
        `
      *
    `
      )
      .eq("status", "for_sale");

    // Apply filters
    if (options?.filters) {
      const { filters } = options;

      if (filters.category) {
        query = query.eq("category", filters.category);
      }

      if (filters.condition) {
        query = query.eq("condition", filters.condition);
      }

      if (filters.search) {
        query = query.or(
          `title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`
        );
      }
    }

    // Apply sorting
    if (options?.sort) {
      const { by, order } = options.sort;
      query = query.order(by, { ascending: order === "asc" });
    } else {
      // Default: newest first
      query = query.order("created_at", { ascending: false });
    }

    // Apply pagination
    if (options?.pagination) {
      const { limit = 20, offset = 0 } = options.pagination;
      query = query.range(offset, offset + limit - 1);
    }

    const { data: listings, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch listings: ${error.message}`);
    }

    // Fetch details for each listing
    const listingsWithDetails = await Promise.all(
      (listings || []).map(async (listing) => {
        const result: ListingWithDetails = { ...listing };

        // Fetch vehicle details if category is vehicle
        if (listing.category === "vehicle") {
          const { data: vehicleDetails } = await supabase
            .from("listing_vehicle_details")
            .select("*")
            .eq("listing_id", listing.id)
            .single();

          result.vehicle_details = vehicleDetails || null;
        }

        // Fetch active sale
        const { data: sale } = await supabase
          .from("listing_sales")
          .select("*")
          .eq("listing_id", listing.id)
          .eq("status", "active")
          .single();

        result.sale = sale || null;

        // Fetch locations
        const { data: locations } = await supabase
          .from("listing_locations")
          .select("*")
          .eq("listing_id", listing.id)
          .order("is_primary", { ascending: false });

        result.locations = locations || [];
        result.primary_location =
          locations?.find((loc) => loc.is_primary) || locations?.[0] || null;

        return result;
      })
    );

    // Apply post-fetch filters
    let filteredListings = listingsWithDetails;

    if (options?.filters) {
      const { filters } = options;

      if (filters.min_price !== undefined) {
        const minPrice = filters.min_price;
        filteredListings = filteredListings.filter(
          (l) => l.sale && l.sale.price >= minPrice
        );
      }

      if (filters.max_price !== undefined) {
        const maxPrice = filters.max_price;
        filteredListings = filteredListings.filter(
          (l) => l.sale && l.sale.price <= maxPrice
        );
      }

      if (filters.currency) {
        filteredListings = filteredListings.filter(
          (l) => l.sale && l.sale.currency === filters.currency
        );
      }

      if (filters.make) {
        filteredListings = filteredListings.filter(
          (l) => l.vehicle_details && l.vehicle_details.make === filters.make
        );
      }

      if (filters.model) {
        const model = filters.model;
        filteredListings = filteredListings.filter((l) =>
          l.vehicle_details?.model.toLowerCase().includes(model.toLowerCase())
        );
      }

      if (filters.min_year) {
        const minYear = filters.min_year;
        filteredListings = filteredListings.filter(
          (l) => l.vehicle_details && l.vehicle_details.year >= minYear
        );
      }

      if (filters.max_year) {
        const maxYear = filters.max_year;
        filteredListings = filteredListings.filter(
          (l) => l.vehicle_details && l.vehicle_details.year <= maxYear
        );
      }

      if (filters.min_mileage) {
        const minMileage = filters.min_mileage;
        filteredListings = filteredListings.filter(
          (l) =>
            l.vehicle_details?.mileage_km &&
            l.vehicle_details.mileage_km >= minMileage
        );
      }

      if (filters.max_mileage) {
        const maxMileage = filters.max_mileage;
        filteredListings = filteredListings.filter(
          (l) =>
            l.vehicle_details?.mileage_km &&
            l.vehicle_details.mileage_km <= maxMileage
        );
      }

      if (filters.location) {
        const location = filters.location;
        filteredListings = filteredListings.filter((l) =>
          l.primary_location
            ? l.primary_location.city
                ?.toLowerCase()
                .includes(location.toLowerCase()) ||
              l.primary_location.country
                ?.toLowerCase()
                .includes(location.toLowerCase())
            : false
        );
      }
    }

    // Filter by map bounds if provided
    if (options?.mapBounds) {
      const { north, south, east, west } = options.mapBounds;
      filteredListings = filteredListings.filter((l) => {
        const loc = l.primary_location;
        if (!loc || loc.latitude === null || loc.longitude === null) {
          return false;
        }
        return (
          loc.latitude >= south &&
          loc.latitude <= north &&
          loc.longitude >= west &&
          loc.longitude <= east
        );
      });
    }

    // Sort by is_top if sale exists
    filteredListings.sort((a, b) => {
      if (a.sale?.is_top && !b.sale?.is_top) {
        return -1;
      }
      if (!a.sale?.is_top && b.sale?.is_top) {
        return 1;
      }
      return 0;
    });

    return filteredListings;
  } catch (error) {
    // If it's a network error, provide more context
    if (
      error instanceof TypeError &&
      error.message.includes("Failed to fetch")
    ) {
      throw new Error(
        "Failed to fetch listings: Network error. Please check your internet connection and Supabase configuration."
      );
    }
    throw error;
  }
}

export async function getMyListings(
  userId: string
): Promise<ListingWithDetails[]> {
  try {
    const { data: listings, error } = await supabase
      .from("listings")
      .select("*")
      .eq("owner_id", userId)
      .neq("status", "deleted")
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch user listings: ${error.message}`);
    }

    // Fetch details for each listing
    const listingsWithDetails = await Promise.all(
      (listings || []).map(async (listing) => {
        const result: ListingWithDetails = { ...listing };

        // Fetch vehicle details if category is vehicle
        if (listing.category === "vehicle") {
          const { data: vehicleDetails } = await supabase
            .from("listing_vehicle_details")
            .select("*")
            .eq("listing_id", listing.id)
            .single();

          result.vehicle_details = vehicleDetails || null;
        }

        // Fetch latest sale (active or not)
        const { data: sale } = await supabase
          .from("listing_sales")
          .select("*")
          .eq("listing_id", listing.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        result.sale = sale || null;

        // Fetch locations
        const { data: locations } = await supabase
          .from("listing_locations")
          .select("*")
          .eq("listing_id", listing.id)
          .order("is_primary", { ascending: false });

        result.locations = locations || [];
        result.primary_location =
          locations?.find((loc) => loc.is_primary) || locations?.[0] || null;

        return result;
      })
    );

    return listingsWithDetails;
  } catch (error) {
    // If it's a network error, provide more context
    if (
      error instanceof TypeError &&
      error.message.includes("Failed to fetch")
    ) {
      throw new Error(
        "Failed to fetch user listings: Network error. Please check your internet connection and Supabase configuration."
      );
    }
    throw error;
  }
}

// =====================================================
// UPDATE
// =====================================================

export async function updateListing(
  listingId: string,
  data: UpdateListingData
): Promise<ListingWithDetails> {
  // Update main listing
  const listingData: Record<string, unknown> = {};
  if (data.title !== undefined) {
    listingData.title = data.title;
  }
  if (data.description !== undefined) {
    listingData.description = data.description;
  }
  if (data.category !== undefined) {
    listingData.category = data.category;
  }
  if (data.condition !== undefined) {
    listingData.condition = data.condition;
  }
  if (data.photos !== undefined) {
    listingData.photos = data.photos;
  }
  if (data.status !== undefined) {
    listingData.status = data.status;
  }

  const { error: listingError } = await supabase
    .from("listings")
    .update(listingData)
    .eq("id", listingId);

  if (listingError) {
    throw new Error(`Failed to update listing: ${listingError.message}`);
  }

  // Update vehicle details if provided
  if (data.vehicle_details) {
    // Check if vehicle details exist
    const { data: existing } = await supabase
      .from("listing_vehicle_details")
      .select("listing_id")
      .eq("listing_id", listingId)
      .single();

    if (existing) {
      // Update existing
      const { error: vehicleError } = await supabase
        .from("listing_vehicle_details")
        .update(data.vehicle_details)
        .eq("listing_id", listingId);

      if (vehicleError) {
        throw new Error(
          `Failed to update vehicle details: ${vehicleError.message}`
        );
      }
    }
  }

  // Update sale if provided
  if (data.sale) {
    // Check if sale exists
    const { data: existingSale } = await supabase
      .from("listing_sales")
      .select("id")
      .eq("listing_id", listingId)
      .eq("status", "active")
      .single();

    if (existingSale) {
      // Update existing
      const { error: saleError } = await supabase
        .from("listing_sales")
        .update(data.sale)
        .eq("id", existingSale.id);

      if (saleError) {
        throw new Error(`Failed to update sale: ${saleError.message}`);
      }
    }
  }

  // Update locations if provided
  if (data.locations) {
    // Delete existing locations
    await supabase
      .from("listing_locations")
      .delete()
      .eq("listing_id", listingId);

    // Insert new locations
    const locations = data.locations.map((loc) => {
      // Remove listing_id from location data if present
      const { listing_id: _omittedListingId, ...locData } = loc as Record<
        string,
        unknown
      > & { listing_id?: string };
      return {
        listing_id: listingId,
        ...locData,
      };
    });

    const { error: locationsError } = await supabase
      .from("listing_locations")
      .insert(locations);

    if (locationsError) {
      throw new Error(`Failed to update locations: ${locationsError.message}`);
    }
  }

  return getListingWithDetails(listingId);
}

export async function publishListing(
  listingId: string,
  saleData: { price: number; currency?: string; is_top?: boolean }
): Promise<void> {
  // Update listing status
  await supabase
    .from("listings")
    .update({ status: "for_sale" })
    .eq("id", listingId);

  // Create or update sale
  await supabase.from("listing_sales").upsert({
    listing_id: listingId,
    price: saleData.price,
    currency: saleData.currency || "CZK",
    is_top: saleData.is_top,
    status: "active",
  });
}

export async function unpublishListing(listingId: string): Promise<void> {
  // Update listing status
  await supabase
    .from("listings")
    .update({ status: "owned" })
    .eq("id", listingId);

  // Deactivate sale
  await supabase
    .from("listing_sales")
    .update({ status: "cancelled" })
    .eq("listing_id", listingId)
    .eq("status", "active");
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
  const { data: offer, error } = await supabase
    .from("listing_offers")
    .insert({
      listing_id: listingId,
      buyer_id: buyerId,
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

  return offer;
}

export async function getListingOffers(
  listingId: string
): Promise<ListingOffer[]> {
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

export async function getMyOffers(
  buyerId: string
): Promise<ListingOfferWithListing[]> {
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

export async function acceptOffer(offerId: string): Promise<ListingTransfer> {
  // Get offer details
  const { data: offer, error: offerError } = await supabase
    .from("listing_offers")
    .select("*, listing:listings(owner_id)")
    .eq("id", offerId)
    .single();

  if (offerError || !offer) {
    throw new Error(`Failed to fetch offer: ${offerError?.message}`);
  }

  // Update offer status
  await supabase
    .from("listing_offers")
    .update({ status: "accepted" })
    .eq("id", offerId);

  // Get buyer email
  const { data: buyer } = await supabase
    .from("users")
    .select("email")
    .eq("id", offer.buyer_id)
    .single();

  // Create transfer
  const { data: transfer, error: transferError } = await supabase
    .from("listing_transfers")
    .insert({
      listing_id: offer.listing_id,
      offer_id: offerId,
      seller_id: offer.listing.owner_id,
      buyer_id: offer.buyer_id,
      buyer_email: buyer?.email || "",
      final_price: offer.offered_price,
      currency: offer.currency || "CZK",
      status: "pending",
    })
    .select()
    .single();

  if (transferError) {
    throw new Error(`Failed to create transfer: ${transferError.message}`);
  }

  // Update listing status
  await supabase
    .from("listings")
    .update({ status: "pending_transfer" })
    .eq("id", offer.listing_id);

  return transfer;
}

export async function rejectOffer(offerId: string): Promise<void> {
  await supabase
    .from("listing_offers")
    .update({ status: "rejected" })
    .eq("id", offerId);
}

// =====================================================
// TRANSFERS
// =====================================================

export async function getTransfer(
  transferId: string
): Promise<ListingTransfer | null> {
  const { data, error } = await supabase
    .from("listing_transfers")
    .select("*")
    .eq("id", transferId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch transfer: ${error.message}`);
  }

  return data;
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

  return data;
}

export async function getMyTransfers(
  userId: string
): Promise<ListingTransfer[]> {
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
  const { error } = await supabase
    .from("listing_transfers")
    .update({ buyer_confirmed: true })
    .eq("id", transferId);

  if (error) {
    throw new Error(`Failed to confirm transfer: ${error.message}`);
  }

  // Check if both parties confirmed
  const transfer = await getTransfer(transferId);
  if (transfer?.buyer_confirmed && transfer?.seller_confirmed) {
    await completeTransfer(transferId);
  }
}

export async function confirmTransferAsSeller(
  transferId: string
): Promise<void> {
  const { error } = await supabase
    .from("listing_transfers")
    .update({ seller_confirmed: true })
    .eq("id", transferId);

  if (error) {
    throw new Error(`Failed to confirm transfer: ${error.message}`);
  }

  // Check if both parties confirmed
  const transfer = await getTransfer(transferId);
  if (transfer?.buyer_confirmed && transfer?.seller_confirmed) {
    await completeTransfer(transferId);
  }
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

  // Update transfer status
  await supabase
    .from("listing_transfers")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", transferId);

  // Update listing ownership and status
  await supabase
    .from("listings")
    .update({
      owner_id: transfer.buyer_id,
      status: "sold",
    })
    .eq("id", transfer.listing_id);
}

export async function cancelTransfer(transferId: string): Promise<void> {
  const transfer = await getTransfer(transferId);
  if (!transfer) {
    throw new Error("Transfer not found");
  }

  // Update transfer status
  await supabase
    .from("listing_transfers")
    .update({ status: "cancelled" })
    .eq("id", transferId);

  // Revert listing to for_sale
  await supabase
    .from("listings")
    .update({ status: "for_sale" })
    .eq("id", transfer.listing_id);
}

// =====================================================
// HELPERS
// =====================================================

export async function getListingStats(userId: string): Promise<ListingStats> {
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

export async function markTransferNotificationAsRead(
  notificationId: string
): Promise<void> {
  const { error } = await supabase
    .from("listing_transfer_notifications")
    .update({ read: true })
    .eq("id", notificationId);

  if (error) {
    throw new Error(`Failed to mark notification as read: ${error.message}`);
  }
}

export async function getMyListingTransferNotifications(
  userId: string
): Promise<ListingTransferNotification[]> {
  const { data: notifications, error } = await supabase
    .from("listing_transfer_notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch transfer notifications: ${error.message}`);
  }

  return notifications || [];
}

// =====================================================
// OFFER NOTIFICATIONS
// =====================================================

export async function getUnreadOffersCountAsBuyer(
  buyerId: string
): Promise<number> {
  const { count, error } = await supabase
    .from("listing_offers")
    .select("*", { count: "exact", head: true })
    .eq("buyer_id", buyerId)
    .eq("read_by_buyer", false)
    .in("status", ["accepted", "rejected"]);

  if (error) {
    console.error("Failed to fetch unread offers count:", error);
    return 0;
  }

  return count || 0;
}

export async function getUnreadOffersCountAsSeller(
  sellerId: string
): Promise<number> {
  // First, get the seller's listing IDs
  const { data: listingsData, error: listingsError } = await supabase
    .from("listings")
    .select("id")
    .eq("owner_id", sellerId);

  if (listingsError || !listingsData || listingsData.length === 0) {
    return 0;
  }

  const listingIds = listingsData.map((l) => l.id);

  const { count, error } = await supabase
    .from("listing_offers")
    .select("listing_id", { count: "exact", head: true })
    .eq("read_by_seller", false)
    .eq("status", "pending")
    .in("listing_id", listingIds);

  if (error) {
    console.error("Failed to fetch unread seller offers count:", error);
    return 0;
  }

  return count || 0;
}

export async function markOfferAsReadBySeller(
  offerId: string,
  sellerId: string
): Promise<void> {
  const { error } = await supabase.rpc("mark_offer_read_by_seller", {
    p_offer_id: offerId,
    p_seller_id: sellerId,
  });

  if (error) {
    console.error("Failed to mark offer as read by seller:", error);
  }
}

export async function markOfferAsReadByBuyer(
  offerId: string,
  buyerId: string
): Promise<void> {
  const { error } = await supabase.rpc("mark_offer_read_by_buyer", {
    p_offer_id: offerId,
    p_buyer_id: buyerId,
  });

  if (error) {
    console.error("Failed to mark offer as read by buyer:", error);
  }
}
