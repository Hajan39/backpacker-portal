import { trackStep } from "@/services/analytics/steps";
import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";
import type { WatchCriteria } from "./watch-criteria";

export type ListingWatch = Omit<Tables<"listing_watches">, "kind"> &
  WatchCriteria;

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
  return data as ListingWatch[];
}

export async function createWatch(
  ownerId: string,
  criteria: WatchCriteria,
  name: string | null = null
): Promise<void> {
  const { error } = await supabase
    .from("listing_watches")
    .insert({ ...criteria, name, owner_id: ownerId });
  if (error) {
    throw new WatchError(REASONS[error.code] ?? "failed", error.message);
  }
  trackStep("watch_created", { kind: criteria.kind });
}

/** What was there before the change does not count as new. */
export async function changeWatch(
  id: string,
  { kind: _kind, ...criteria }: WatchCriteria,
  name: string | null
): Promise<void> {
  const { error } = await supabase
    .from("listing_watches")
    .update({ ...criteria, name })
    .eq("id", id)
    .select("id")
    .single();
  if (error) {
    throw new WatchError(REASONS[error.code] ?? "failed", error.message);
  }
}

export async function pauseWatch(id: string, paused: boolean): Promise<void> {
  const { error } = await supabase
    .from("listing_watches")
    // The server writes its own time.
    .update({ paused_at: paused ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id")
    .single();
  if (error) {
    throw new Error(`Failed to change alert: ${error.message}`);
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
