import type { Tables, TablesInsert, TablesUpdate } from "./database.types";

// =====================================================
// DATABASE TYPES
// =====================================================

export type Listing = Tables<"listings">;
export type ListingInsert = TablesInsert<"listings">;
export type ListingUpdate = TablesUpdate<"listings">;

export type ListingVehicleDetails = Tables<"listing_vehicle_details">;
export type ListingVehicleDetailsInsert =
  TablesInsert<"listing_vehicle_details">;
export type ListingVehicleDetailsUpdate =
  TablesUpdate<"listing_vehicle_details">;

export type ListingSale = Tables<"listing_sales">;
export type ListingSaleInsert = TablesInsert<"listing_sales">;
export type ListingSaleUpdate = TablesUpdate<"listing_sales">;

export type ListingLocation = Tables<"listing_locations">;
export type ListingLocationInsert = TablesInsert<"listing_locations">;
export type ListingLocationUpdate = TablesUpdate<"listing_locations">;

export type ListingOffer = Tables<"listing_offers">;
export type ListingOfferInsert = TablesInsert<"listing_offers">;
export type ListingOfferUpdate = TablesUpdate<"listing_offers">;

export type ListingTransfer = Tables<"listing_transfers">;
export type ListingTransferInsert = TablesInsert<"listing_transfers">;
export type ListingTransferUpdate = TablesUpdate<"listing_transfers">;

export type ListingRental = Tables<"listing_rentals">;

export type ListingTransferNotification =
  Tables<"listing_transfer_notifications">;
export type ListingTransferNotificationInsert =
  TablesInsert<"listing_transfer_notifications">;
export type ListingTransferNotificationUpdate =
  TablesUpdate<"listing_transfer_notifications">;
// =====================================================
// EXTENDED TYPES
// =====================================================

export type ListingWithDetails = Listing & {
  vehicle_details?: ListingVehicleDetails | null;
  sale?: ListingSale | null;
  /** End of a paid promotion that runs now. */
  promoted_until?: string | null;
  /** The terms of lending, where the query asked for them. */
  rental?: ListingRental | null;
  locations?: ListingLocation[];
  primary_location?: ListingLocation | null;
};

export type ListingWithOwner = ListingWithDetails & {
  owner: {
    id: string;
    name: string;
    display_name: string | null;
    profile_picture: string | null;
  } | null;
};

export type ListingWithOffers = ListingWithDetails & {
  offers?: ListingOffer[];
  active_offers_count?: number;
};

// =====================================================
// LISTING OWNER TYPE (for embedded relations)
// =====================================================

export type ListingOwnerBasic = {
  id: string;
  name: string;
  display_name: string | null;
  profile_picture: string | null;
};

// =====================================================
// OFFER WITH LISTING (for buyer's offers list)
// =====================================================

export type ListingBasicForOffer = {
  id: string;
  title: string;
  status: string | null;
  category: string;
  photos: string[] | null;
  owner: ListingOwnerBasic | null;
  sale: { price: number; currency: string | null }[] | null;
};

export type ListingOfferWithListing = ListingOffer & {
  listing: ListingBasicForOffer | null;
};

// =====================================================
// ENUMS
// =====================================================

export const LISTING_CATEGORIES = {
  VEHICLE: "vehicle",
  CAMPING_GEAR: "camping_gear",
  ELECTRONICS: "electronics",
  CLOTHING: "clothing",
  TOOLS: "tools",
  SPORTS: "sports",
  BOOKS: "books",
  OTHER: "other",
} as const;

export type ListingCategory =
  (typeof LISTING_CATEGORIES)[keyof typeof LISTING_CATEGORIES];

export const LISTING_STATUS = {
  OWNED: "owned",
  FOR_SALE: "for_sale",
  PENDING_TRANSFER: "pending_transfer",
  SOLD: "sold",
  DELETED: "deleted",
} as const;

export type ListingStatus =
  (typeof LISTING_STATUS)[keyof typeof LISTING_STATUS];

export const LISTING_CONDITION = {
  NEW: "new",
  EXCELLENT: "excellent",
  GOOD: "good",
  FAIR: "fair",
  POOR: "poor",
} as const;

export type ListingCondition =
  (typeof LISTING_CONDITION)[keyof typeof LISTING_CONDITION];

export const OFFER_STATUS = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
  EXPIRED: "expired",
} as const;

export type OfferStatus = (typeof OFFER_STATUS)[keyof typeof OFFER_STATUS];

export const TRANSFER_STATUS = {
  PENDING: "pending",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
} as const;

export type TransferStatus =
  (typeof TRANSFER_STATUS)[keyof typeof TRANSFER_STATUS];

// =====================================================
// FORM/CREATE TYPES
// =====================================================

export type CreateListingData = {
  title: string;
  description: string;
  seller_business?: boolean;
  category: string;
  condition?: string | null;
  photos?: string[] | null;
  status?: string;
  vehicle_details?: Omit<ListingVehicleDetailsInsert, "listing_id">;
  sale?: Omit<ListingSaleInsert, "listing_id">;
  locations?: Omit<ListingLocationInsert, "listing_id">[];
};

export type UpdateListingData = {
  title?: string;
  seller_business?: boolean;
  description?: string;
  category?: string;
  condition?: string | null;
  photos?: string[] | null;
  status?: string;
  vehicle_details?: ListingVehicleDetailsUpdate;
  sale?: ListingSaleUpdate;
  locations?: ListingLocationInsert[];
};

// =====================================================
// FILTER TYPES
// =====================================================

export type ListingFilters = {
  category?: string;
  condition?: string;
  status?: string;
  min_price?: number;
  max_price?: number;
  currency?: string;
  location?: string;
  search?: string;
  owner_id?: string;
  // Vehicle-specific
  make?: string;
  model?: string;
  min_year?: number;
  max_year?: number;
  min_mileage?: number;
  max_mileage?: number;
  has_inspection?: boolean;
};

export type ListingSortBy =
  | "created_at"
  | "title"
  | "price"
  | "year"
  | "mileage_km";
export type ListingSortOrder = "asc" | "desc";

export type MapBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type ListingQueryOptions = {
  /** What members lend instead of what they sell. */
  forRent?: boolean;
  /** Only promoted adverts. */
  promoted?: boolean;
  filters?: ListingFilters;
  sort?: {
    by: ListingSortBy;
    order: ListingSortOrder;
  };
  pagination?: {
    limit: number;
    offset: number;
  };
  mapBounds?: MapBounds;
};

// =====================================================
// STATS TYPES
// =====================================================

export type ListingStats = {
  total: number;
  owned: number;
  for_sale: number;
  pending_transfer: number;
  sold: number;
};
