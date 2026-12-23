import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { Tables, TablesInsert } from "@/types/database.types";
import { earliestToday } from "@/utils/local-date";
import { cleanSearchTerm } from "@/utils/postgrest";
import { townKey } from "@/utils/town-key";

export type Ride = Tables<"rides">;
export type RideRequest = Tables<"ride_requests">;
export type RideSearch = { from: string; to: string; date: string };
export type RidePerson = { name: string; picture: string | null };

const LIST_LIMIT = 50;

export async function searchRides({
  from,
  to,
  date,
}: RideSearch): Promise<Ride[]> {
  const today = earliestToday();
  let query = supabase
    .from("rides")
    .select("*")
    .is("cancelled_at", null)
    .gte("departure_date", date > today ? date : today)
    .order("departure_date")
    .order("departure_time")
    .limit(LIST_LIMIT);
  const fromKey = townKey(cleanSearchTerm(from));
  const toKey = townKey(cleanSearchTerm(to));
  if (fromKey) {
    query = query.ilike("from_key", `%${fromKey}%`);
  }
  if (toKey) {
    query = query.ilike("to_key", `%${toKey}%`);
  }
  const { data, error } = await query;
  if (error) {
    throw error;
  }
  return data;
}

export async function myRides(userId: string): Promise<Ride[]> {
  const { data, error } = await supabase
    .from("rides")
    .select("*")
    .eq("driver_id", userId)
    .order("departure_date", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) {
    throw error;
  }
  return data;
}

export async function myRequests(userId: string) {
  const { data, error } = await supabase
    .from("ride_requests")
    .select("*, rides(*)")
    .eq("member_id", userId)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) {
    throw error;
  }
  return data;
}

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** Null when there is no such ride, or it is not for this member to see. */
export async function getRide(id: string): Promise<Ride | null> {
  if (!UUID.test(id)) {
    return null;
  }
  const { data, error } = await supabase
    .from("rides")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data;
}

/** The driver gets all of them, anybody else only their own. */
export async function rideRequests(rideId: string): Promise<RideRequest[]> {
  const { data, error } = await supabase
    .from("ride_requests")
    .select("*")
    .eq("ride_id", rideId)
    .order("created_at");
  if (error) {
    throw error;
  }
  return data;
}

/** Names by member id. */
export async function ridePeople(
  rideIds: string[]
): Promise<Record<string, RidePerson>> {
  if (rideIds.length === 0) {
    return {};
  }
  const { data, error } = await supabase.rpc("ride_people", {
    p_ride_ids: rideIds,
  });
  if (error) {
    throw error;
  }
  return Object.fromEntries(
    data.map(({ member_id, name, picture }) => [member_id, { name, picture }])
  );
}

export async function createRide(ride: TablesInsert<"rides">): Promise<string> {
  const { data, error } = await supabase
    .from("rides")
    .insert(ride)
    .select("id")
    .single();
  if (error) {
    throw error;
  }
  return data.id;
}

export async function cancelRide(id: string): Promise<void> {
  const { error } = await supabase
    .from("rides")
    .update({ cancelled_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .single();
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function requestSeat(
  request: TablesInsert<"ride_requests">
): Promise<void> {
  const { error } = await supabase.from("ride_requests").insert(request);
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function answerRequest(
  requestId: string,
  accept: boolean
): Promise<void> {
  const { error } = await supabase.rpc("answer_ride_request", {
    p_request_id: requestId,
    p_accept: accept,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function withdrawRequest(requestId: string): Promise<void> {
  const { error } = await supabase.rpc("withdraw_ride_request", {
    p_request_id: requestId,
  });
  if (error) {
    throw error;
  }
}
