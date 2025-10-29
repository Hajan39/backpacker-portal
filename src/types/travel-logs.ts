import type { Tables, TablesInsert, TablesUpdate } from "./database.types";

// Database types
export type TravelLog = Tables<"travel_logs">;
export type TravelLogInsert = TablesInsert<"travel_logs">;
export type TravelLogUpdate = TablesUpdate<"travel_logs">;

// Travel log visibility enum
export enum TravelLogVisibility {
  PRIVATE = "PRIVATE",
  PUBLIC = "PUBLIC",
}

// Application types for creating/updating travel logs
export type CreateTravelLogData = Omit<
  TravelLogInsert,
  "id" | "created_at" | "updated_at"
> & {
  photos?: string[];
};

export type UpdateTravelLogData = Omit<
  TravelLogUpdate,
  "id" | "user_id" | "created_at" | "updated_at"
>;

// Extended type with user details
export type TravelLogWithUser = TravelLog & {
  user?: {
    id: string;
    name: string;
    profile_picture: string | null;
  };
};

// Filters for querying travel logs
export type TravelLogFilters = {
  user_id?: string;
  visibility?: TravelLogVisibility;
  location?: string;
  search?: string;
};

// Sorting options
export type TravelLogSortBy = "created_at" | "title";
export type TravelLogSortOrder = "asc" | "desc";

export type TravelLogSort = {
  by: TravelLogSortBy;
  order: TravelLogSortOrder;
};

// Pagination
export type TravelLogPagination = {
  limit?: number;
  offset?: number;
};

// Query options
export type TravelLogQueryOptions = {
  filters?: TravelLogFilters;
  sort?: TravelLogSort;
  pagination?: TravelLogPagination;
};

