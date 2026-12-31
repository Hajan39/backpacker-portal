import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";
import type { OutdoorPlace } from "@/types/outdoors";
import type { Box } from "./outdoor-places";
import type { SpotKind, SpotRow } from "./spot-form";

/** Without who added it: guests may not ask for that. */
const COLUMNS =
  "id, kind, name, note, lat, lng, access, free, created_at, updated_at";
export type Spot = Omit<Tables<"outdoor_spots">, "owner_id">;
export type SpotAuthor = {
  member_id: string;
  name: string;
  picture: string | null;
};

/** As many as a map can show. */
export const SPOT_LIMIT = 500;
const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** The places on a piece of the map, the newest first. */
export async function spotsIn(
  { south, west, north, east }: Box,
  signal: AbortSignal
): Promise<Spot[]> {
  const { data, error } = await supabase
    .from("outdoor_spots")
    .select(COLUMNS)
    .gte("lat", south)
    .lte("lat", north)
    .gte("lng", west)
    .lte("lng", east)
    .order("created_at", { ascending: false })
    .limit(SPOT_LIMIT)
    .abortSignal(signal);
  if (error) {
    throw error;
  }
  return data;
}

/** A place on the map: from OpenStreetMap, or with what a member wrote. */
export type MapPlace = OutdoorPlace & { spot?: Spot };

export const placeOfSpot = (spot: Spot): MapPlace => ({
  id: spot.id,
  kind: spot.kind as SpotKind,
  lat: spot.lat,
  lng: spot.lng,
  name: spot.name,
  ...(spot.free !== null && { fee: !spot.free }),
  spot,
});

/** Null when there is none, or it is not for this visitor to see. */
export async function getSpot(id: string): Promise<Spot | null> {
  if (!UUID.test(id)) {
    return null;
  }
  const { data, error } = await supabase
    .from("outdoor_spots")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data;
}

/** Who added it. Only members get an answer. */
export async function getSpotAuthor(id: string): Promise<SpotAuthor | null> {
  const { data, error } = await supabase.rpc("spot_author", { p_spot: id });
  if (error) {
    throw error;
  }
  return data[0] ?? null;
}

export async function saveSpot(
  row: SpotRow,
  userId: string,
  id?: string
): Promise<string> {
  const { data, error } = await (id
    ? supabase.from("outdoor_spots").update(row).eq("id", id)
    : supabase.from("outdoor_spots").insert({ ...row, owner_id: userId })
  )
    .select("id")
    .single();
  if (error) {
    throw error;
  }
  return data.id;
}

export async function deleteSpot(id: string): Promise<void> {
  const { error } = await supabase
    .from("outdoor_spots")
    .delete()
    .eq("id", id)
    .select("id")
    .single();
  if (error) {
    throw error;
  }
}
