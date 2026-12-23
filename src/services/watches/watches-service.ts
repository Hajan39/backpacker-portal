import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";
import type { WatchCriteria } from "./watch-criteria";

export type ListingWatch = Tables<"listing_watches">;

export type WatchErrorReason = "limit" | "duplicate" | "failed";

export class WatchError extends Error {
  readonly reason: WatchErrorReason;

  constructor(reason: WatchErrorReason, message: string) {
    super(message);
    this.reason = reason;
  }
}

const REASONS: Record<string, WatchErrorReason> = {
  "54000": "limit",
  "23505": "duplicate",
};

export async function listWatches(ownerId: string): Promise<ListingWatch[]> {
  const { data, error } = await supabase
    .from("listing_watches")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) {
    throw new Error(`Failed to load alerts: ${error.message}`);
  }
  return data;
}

export async function createWatch(
  ownerId: string,
  criteria: WatchCriteria
): Promise<void> {
  const { error } = await supabase
    .from("listing_watches")
    .insert({ ...criteria, owner_id: ownerId });
  if (error) {
    throw new WatchError(REASONS[error.code] ?? "failed", error.message);
  }
}

export async function deleteWatch(id: string): Promise<void> {
  const { error } = await supabase
    .from("listing_watches")
    .delete()
    .eq("id", id);
  if (error) {
    throw new Error(`Failed to delete alert: ${error.message}`);
  }
}
