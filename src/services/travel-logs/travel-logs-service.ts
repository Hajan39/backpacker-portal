import { forgetPhotos } from "@/services/photos-service";
import { supabase } from "@/settings/supabase";
import type {
  CreateTravelLogData,
  TravelLog,
  TravelLogQueryOptions,
  UpdateTravelLogData,
} from "@/types/travel-logs";
import { cleanSearchTerm } from "@/utils/postgrest";
import { fetchOne, handleNetworkError } from "@/utils/supabase-helpers";

/**
 * Travel Logs Service - Manages travel journals and diaries
 */

// =====================================================
// CREATE
// =====================================================

export async function createTravelLog(
  data: CreateTravelLogData
): Promise<TravelLog> {
  const { data: log, error } = await supabase
    .from("travel_logs")
    .insert(data)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create travel log: ${error.message}`, {
      cause: error,
    });
  }

  return log;
}

// =====================================================
// READ
// =====================================================

export function getTravelLogById(logId: string): Promise<TravelLog | null> {
  return fetchOne<TravelLog>("travel_logs", logId);
}

export async function getTravelLog(logId: string): Promise<TravelLog> {
  const { data: log, error } = await supabase
    .from("travel_logs")
    .select("*")
    .eq("id", logId)
    .single();

  if (error) {
    throw new Error(`Failed to fetch travel log: ${error.message}`);
  }

  if (!log) {
    throw new Error("Travel log not found");
  }

  return log;
}

export async function getMyTravelLogs(userId: string): Promise<TravelLog[]> {
  const { data: logs, error } = await supabase
    .from("travel_logs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch user travel logs: ${error.message}`);
  }

  return logs || [];
}

export async function getPublicTravelLogs(
  options?: TravelLogQueryOptions
): Promise<TravelLog[]> {
  try {
    let query = supabase
      .from("travel_logs")
      .select("*")
      .eq("visibility", "PUBLIC");

    // Apply filters
    if (options?.filters) {
      const { filters } = options;

      if (filters.kind) {
        query = query.eq("kind", filters.kind);
      }

      const location = cleanSearchTerm(filters.location ?? "");
      if (location) {
        query = query.ilike("location", `%${location}%`);
      }

      const search = cleanSearchTerm(filters.search ?? "");
      if (search) {
        query = query.or(
          `title.ilike.%${search}%,content.ilike.%${search}%,location.ilike.%${search}%`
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
      query = query.order("id").range(offset, offset + limit - 1);
    }

    const { data: logs, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch public travel logs: ${error.message}`);
    }

    return logs || [];
  } catch (error) {
    handleNetworkError("Failed to fetch public travel logs", error);
  }
}

// =====================================================
// UPDATE
// =====================================================

export async function updateTravelLog(
  logId: string,
  data: UpdateTravelLogData
): Promise<TravelLog> {
  const { data: log, error } = await supabase
    .from("travel_logs")
    .update(data)
    .eq("id", logId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update travel log: ${error.message}`, {
      cause: error,
    });
  }

  return log;
}

// =====================================================
// DELETE
// =====================================================

export async function deleteTravelLog(logId: string): Promise<void> {
  const { data, error } = await supabase
    .from("travel_logs")
    .delete()
    .eq("id", logId)
    .select("photos")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to delete travel log: ${error.message}`);
  }
  await forgetPhotos(data?.photos ?? []);
}
