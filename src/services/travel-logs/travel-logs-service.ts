import { supabase } from "../../settings/supabase";
import type {
  CreateTravelLogData,
  TravelLog,
  TravelLogQueryOptions,
  TravelLogWithUser,
  UpdateTravelLogData,
} from "../../types/travel-logs";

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
    throw new Error(`Failed to create travel log: ${error.message}`);
  }

  return log;
}

// =====================================================
// READ
// =====================================================

export async function getTravelLogById(
  logId: string
): Promise<TravelLog | null> {
  const { data, error } = await supabase
    .from("travel_logs")
    .select("*")
    .eq("id", logId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch travel log: ${error.message}`);
  }

  return data;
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

export async function getTravelLogWithUser(
  logId: string
): Promise<TravelLogWithUser> {
  const { data: log, error } = await supabase
    .from("travel_logs")
    .select(
      `
      *,
      user:user_id (
        id,
        name,
        profile_picture
      )
    `
    )
    .eq("id", logId)
    .single();

  if (error) {
    throw new Error(`Failed to fetch travel log: ${error.message}`);
  }

  if (!log) {
    throw new Error("Travel log not found");
  }

  return log as TravelLogWithUser;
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

      if (filters.location) {
        query = query.ilike("location", `%${filters.location}%`);
      }

      if (filters.search) {
        query = query.or(
          `title.ilike.%${filters.search}%,content.ilike.%${filters.search}%,location.ilike.%${filters.search}%`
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

    const { data: logs, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch public travel logs: ${error.message}`);
    }

    return logs || [];
  } catch (error) {
    // If it's a network error, provide more context
    if (
      error instanceof TypeError &&
      error.message.includes("Failed to fetch")
    ) {
      throw new Error(
        "Failed to fetch public travel logs: Network error. Please check your internet connection and Supabase configuration."
      );
    }
    throw error;
  }
}

export async function getTravelLogsByUser(
  userId: string,
  includePrivate = false
): Promise<TravelLog[]> {
  let query = supabase.from("travel_logs").select("*").eq("user_id", userId);

  if (!includePrivate) {
    query = query.eq("visibility", "PUBLIC");
  }

  query = query.order("created_at", { ascending: false });

  const { data: logs, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch user travel logs: ${error.message}`);
  }

  return logs || [];
}

export async function getTravelLogsByLocation(
  location: string
): Promise<TravelLog[]> {
  const { data: logs, error } = await supabase
    .from("travel_logs")
    .select("*")
    .eq("visibility", "PUBLIC")
    .ilike("location", `%${location}%`)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(
      `Failed to fetch travel logs by location: ${error.message}`
    );
  }

  return logs || [];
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
    throw new Error(`Failed to update travel log: ${error.message}`);
  }

  return log;
}

export async function toggleTravelLogVisibility(
  logId: string
): Promise<TravelLog> {
  // Get current visibility
  const currentLog = await getTravelLog(logId);
  const newVisibility =
    currentLog.visibility === "PUBLIC" ? "PRIVATE" : "PUBLIC";

  return updateTravelLog(logId, { visibility: newVisibility });
}

// =====================================================
// DELETE
// =====================================================

export async function deleteTravelLog(logId: string): Promise<void> {
  const { error } = await supabase.from("travel_logs").delete().eq("id", logId);

  if (error) {
    throw new Error(`Failed to delete travel log: ${error.message}`);
  }
}

// =====================================================
// HELPERS
// =====================================================

export async function checkTravelLogOwnership(
  logId: string,
  userId: string
): Promise<boolean> {
  const { data: log, error } = await supabase
    .from("travel_logs")
    .select("user_id")
    .eq("id", logId)
    .single();

  if (error || !log) {
    return false;
  }

  return log.user_id === userId;
}

export async function getUserTravelLogCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from("travel_logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to count travel logs: ${error.message}`);
  }

  return count || 0;
}

export async function getPublicTravelLogCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from("travel_logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("visibility", "PUBLIC");

  if (error) {
    throw new Error(`Failed to count public travel logs: ${error.message}`);
  }

  return count || 0;
}
