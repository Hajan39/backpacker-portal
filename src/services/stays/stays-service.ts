import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";
import { cleanSearchTerm } from "@/utils/postgrest";
import { townKey } from "@/utils/town-key";
import type { StayKind, StayRow } from "./stay-form";
import { tidyStayPhotos } from "./stay-photos";

/** Without whose it is: guests may not ask for that. */
const COLUMNS =
  "id, kind, title, description, town, country_code, place, guests, perks, available_from, available_to, min_nights, max_nights, tasks, hours_per_week, days_per_week, pay_per_week, currency, listed_until, ended_at, created_at, updated_at, photos";
export type Stay = Omit<Tables<"stay_offers">, "owner_id" | "town_key">;
export type StaySearch = { kind?: StayKind; country?: string; town?: string };
export type StayHost = {
  member_id: string;
  name: string;
  picture: string | null;
};

const LIST_LIMIT = 50;

/** What is on offer now, the newest first. */
export async function searchStays(
  { kind, country, town }: StaySearch,
  today: string
): Promise<Stay[]> {
  let query = supabase
    .from("stay_offers")
    .select(COLUMNS)
    .is("ended_at", null)
    .gte("listed_until", today);
  if (kind) {
    query = query.eq("kind", kind);
  }
  if (country) {
    query = query.eq("country_code", country);
  }
  const key = townKey(cleanSearchTerm(town ?? ""));
  if (key) {
    query = query.ilike("town_key", `%${key}%`);
  }
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) {
    throw error;
  }
  return data;
}

const NEWEST = 3;

/** The latest offers of other members. Hidden and blocked ones stay in the database. */
export async function newestStays(userId: string, today: string) {
  const { data, error } = await supabase
    .from("stay_offers")
    .select("id, kind, title, town, country_code")
    .neq("owner_id", userId)
    .is("ended_at", null)
    .gte("listed_until", today)
    .order("created_at", { ascending: false })
    .limit(NEWEST);
  if (error) {
    throw error;
  }
  return data;
}

export async function myStays(userId: string): Promise<Stay[]> {
  const { data, error } = await supabase
    .from("stay_offers")
    .select(COLUMNS)
    .eq("owner_id", userId)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) {
    throw error;
  }
  return data;
}

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** Null when there is none, or it is not for this visitor to see. */
export async function getStay(id: string): Promise<Stay | null> {
  if (!UUID.test(id)) {
    return null;
  }
  const { data, error } = await supabase
    .from("stay_offers")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data;
}

/** Whose it is. Only members get an answer. */
export async function getStayHost(id: string): Promise<StayHost | null> {
  const { data, error } = await supabase.rpc("stay_host", { p_stay: id });
  if (error) {
    throw error;
  }
  return data[0] ?? null;
}

/** Saving also puts an offer that ended back on the site. */
export async function saveStay(
  row: StayRow,
  userId: string,
  id?: string
): Promise<string> {
  const { data, error } = await (id
    ? supabase
        .from("stay_offers")
        .update({ ...row, ended_at: null })
        .eq("id", id)
    : supabase.from("stay_offers").insert({ ...row, owner_id: userId })
  )
    .select("id")
    .single();
  if (error) {
    throw error;
  }
  return data.id;
}

export async function endStay(id: string): Promise<void> {
  const { error } = await supabase
    .from("stay_offers")
    .update({ ended_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .single();
  if (error) {
    throw error;
  }
}

export async function deleteStay(stay: Stay, userId: string): Promise<void> {
  const { error } = await supabase
    .from("stay_offers")
    .delete()
    .eq("id", stay.id)
    .select("id")
    .single();
  if (error) {
    throw error;
  }
  await tidyStayPhotos(userId, stay.photos);
}
