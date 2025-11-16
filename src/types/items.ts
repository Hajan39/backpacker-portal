import type { Tables, TablesInsert, TablesUpdate } from "./database.types";

// =====================================================
// ITEMS TYPES (based on existing listings table)
// =====================================================

// Items are stored as listings
export type Item = Tables<"listings">;
export type ItemInsert = TablesInsert<"listings">;
export type ItemUpdate = TablesUpdate<"listings">;

// Extended types with relationships
export type ItemWithDetails = Item & {
  owner?: Tables<"users">;
  images?: string[];
};

export type ItemWithOwner = ItemWithDetails & {
  owner: {
    id: string;
    name: string;
    email: string;
    profile_picture: string | null;
  };
};

// Enums
export const ITEM_CATEGORY = {
  ELECTRONICS: "electronics",
  CLOTHING: "clothing",
  BOOKS: "books",
  SPORTS: "sports",
  HOME: "home",
  TOOLS: "tools",
  OTHER: "other",
} as const;

export type ItemCategory = (typeof ITEM_CATEGORY)[keyof typeof ITEM_CATEGORY];

export const ITEM_CONDITION = {
  NEW: "new",
  LIKE_NEW: "like_new",
  GOOD: "good",
  FAIR: "fair",
  POOR: "poor",
} as const;

export type ItemCondition =
  (typeof ITEM_CONDITION)[keyof typeof ITEM_CONDITION];

export const ITEM_STATUS = {
  ACTIVE: "active",
  SOLD: "sold",
  WITHDRAWN: "withdrawn",
  PENDING: "pending",
} as const;

export type ItemStatus = (typeof ITEM_STATUS)[keyof typeof ITEM_STATUS];

// Form types
export type CreateItemData = {
  title: string;
  description: string;
  category: string;
  condition: string;
  photos?: string[];
};

export type UpdateItemData = {
  title?: string;
  description?: string;
  category?: string;
  condition?: string;
  photos?: string[];
};

// Filter types
export type ItemFilters = {
  category?: string;
  condition?: string;
  min_price?: number;
  max_price?: number;
  search?: string;
  owner_id?: string;
};

export type ItemSortBy = "created_at" | "title" | "price" | "category";
export type ItemSortOrder = "asc" | "desc";

export type ItemQueryOptions = {
  filters?: ItemFilters;
  sort?: {
    by: ItemSortBy;
    order: ItemSortOrder;
  };
  pagination?: {
    limit: number;
    offset: number;
  };
};
