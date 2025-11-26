import type { Tables, TablesInsert, TablesUpdate } from "./database.types";

// Travel log visibility type
export type TravelLogVisibility = "PRIVATE" | "PUBLIC";

// Type aliases for easier migration
export type TravelLog = Tables<"travel_logs">;

// Application types for creating/updating travel logs
export type CreateTravelLogData = Omit<
  TablesInsert<"travel_logs">,
  "id" | "created_at" | "updated_at"
> & {
  photos?: string[];
};

export type UpdateTravelLogData = Omit<
  TablesUpdate<"travel_logs">,
  "id" | "user_id" | "created_at" | "updated_at"
>;

// Extended type with user details
export type TravelLogWithUser = Tables<"travel_logs"> & {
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
