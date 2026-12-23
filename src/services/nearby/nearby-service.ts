import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";

export type Stay = Tables<"member_stays">;

export type StayValues = Pick<
  Stay,
  "town" | "country_code" | "from_date" | "to_date" | "note"
>;

export async function myStays(userId: string): Promise<Stay[]> {
  const { data, error } = await supabase
    .from("member_stays")
    .select("*")
    .eq("member_id", userId)
    .order("from_date")
    .limit(50);
  if (error) {
    throw error;
  }
  return data;
}

export async function saveStay(
  userId: string,
  values: StayValues,
  id?: string
): Promise<void> {
  const table = supabase.from("member_stays");
  const { error } = id
    ? await table.update(values).eq("id", id).select("id").single()
    : await table.insert({ ...values, member_id: userId });
  if (error) {
    throw error;
  }
}

export async function deleteStay(id: string): Promise<void> {
  const { error } = await supabase.from("member_stays").delete().eq("id", id);
  if (error) {
    throw error;
  }
}

/** Others in the town of a stay of one's own, while both are there. */
export async function peopleNearby(stay: Stay) {
  const { data, error } = await supabase.rpc("people_nearby", {
    p_town: stay.town,
    p_country: stay.country_code,
    p_from: stay.from_date,
    p_to: stay.to_date,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function isHiddenFromCommunity(): Promise<boolean> {
  const { data, error } = await supabase.rpc("get_my_profile");
  if (error) {
    throw error;
  }
  return data?.[0]?.is_visible_in_community === false;
}
