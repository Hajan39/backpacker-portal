import { deliverNotifications } from "@/services/notifications/notifications-service";
import { supabase } from "@/settings/supabase";
import type { Database, Tables } from "@/types/database.types";
import type { Period } from "./rental-days";

export type RentalOffer = Tables<"listing_rentals">;
export type Rental = Tables<"rentals">;
export type RentalPeriod = Tables<"rental_periods">;
export type RentalEvent = Tables<"rental_events">;
export type RentalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled"
  | "expired"
  | "active"
  | "returned"
  | "completed";
export type RentalTerms = Pick<
  RentalOffer,
  "price_per_day" | "deposit" | "currency"
>;

type Functions = Database["public"]["Functions"];

/** What the database says when it refuses; the texts are under "errors". */
export const RENTAL_ERRORS = [
  "rental_not_found",
  "rental_closed",
  "rental_own",
  "rental_dates",
  "rental_length",
  "rental_terms",
  "rental_taken",
  "rental_waiting",
  "rental_limit",
  "rental_answered",
  "rental_offer",
  "rental_vehicle",
  "rental_early",
  "rental_still_out",
  "rental_state",
  "rental_open",
  "too_many_writes",
] as const;

const LIST_LIMIT = 200;
const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** Null when it is not offered, or was never set up. */
export async function getRentalOffer(
  listingId: string
): Promise<RentalOffer | null> {
  const { data, error } = await supabase
    .from("listing_rentals")
    .select("*")
    .eq("listing_id", listingId)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data;
}

/** By listing id. */
export async function getRentalOffers(
  listingIds: string[]
): Promise<Record<string, RentalOffer>> {
  if (listingIds.length === 0) {
    return {};
  }
  const { data, error } = await supabase
    .from("listing_rentals")
    .select("*")
    .in("listing_id", listingIds);
  if (error) {
    throw error;
  }
  return Object.fromEntries(data.map((offer) => [offer.listing_id, offer]));
}

export async function saveRentalOffer(
  offer: Functions["set_rental_offer"]["Args"]
): Promise<void> {
  const { error } = await supabase.rpc("set_rental_offer", offer);
  if (error) {
    throw error;
  }
  deliverNotifications();
}

/** Taken days as everybody may see them. */
export async function getBusyDays(listingId: string): Promise<Period[]> {
  const { data, error } = await supabase.rpc("rental_busy_days", {
    p_listing: listingId,
  });
  if (error) {
    throw error;
  }
  return data;
}

/** Taken days as the owner sees them: own blocks and rentals. */
export async function getOwnPeriods(
  listingId: string
): Promise<RentalPeriod[]> {
  const { data, error } = await supabase
    .from("rental_periods")
    .select("*")
    .eq("listing_id", listingId)
    .order("first_day");
  if (error) {
    throw error;
  }
  return data;
}

export async function blockDays(
  listingId: string,
  first: string,
  last: string
): Promise<void> {
  const { error } = await supabase
    .from("rental_periods")
    .insert({ listing_id: listingId, first_day: first, last_day: last });
  if (error) {
    // 23P01: the days overlap with something that is already there.
    throw error.code === "23P01" ? new Error("rental_taken") : error;
  }
}

export async function unblockDays(id: string): Promise<void> {
  const { error } = await supabase.from("rental_periods").delete().eq("id", id);
  if (error) {
    throw error;
  }
}

/** As the owner and as the borrower, newest first. */
export async function getMyRentals(userId: string): Promise<Rental[]> {
  const { data, error } = await supabase
    .from("rentals")
    .select("*")
    .or(`owner_id.eq.${userId},borrower_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) {
    throw error;
  }
  return data;
}

/** Of one thing, for its calendar or for "you have already asked". */
export async function getRentalsOf(
  listingId: string,
  statuses: RentalStatus[]
): Promise<Rental[]> {
  const { data, error } = await supabase
    .from("rentals")
    .select("*")
    .eq("listing_id", listingId)
    .in("status", statuses)
    .order("first_day");
  if (error) {
    throw error;
  }
  return data;
}

/** Null when there is no such rental, or it is somebody else's. */
export async function getRental(
  id: string
): Promise<{ rental: Rental; events: RentalEvent[] } | null> {
  if (!UUID.test(id)) {
    return null;
  }
  const [rental, events] = await Promise.all([
    supabase.from("rentals").select("*").eq("id", id).maybeSingle(),
    supabase.from("rental_events").select("*").eq("rental_id", id).order("id"),
  ]);
  if (rental.error || events.error) {
    throw rental.error ?? events.error;
  }
  return rental.data && { rental: rental.data, events: events.data ?? [] };
}

export async function requestRental(
  listingId: string,
  first: string,
  last: string,
  terms: RentalTerms,
  message: string
): Promise<string> {
  const { data, error } = await supabase.rpc("request_rental", {
    p_listing: listingId,
    p_first_day: first,
    p_last_day: last,
    p_price_per_day: terms.price_per_day,
    p_deposit: terms.deposit,
    p_currency: terms.currency,
    p_message: message,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
  return data;
}

export async function changeRentalDays(
  rentalId: string,
  first: string,
  last: string,
  terms: RentalTerms
): Promise<void> {
  const { error } = await supabase.rpc("change_rental_days", {
    p_rental: rentalId,
    p_first_day: first,
    p_last_day: last,
    p_price_per_day: terms.price_per_day,
    p_deposit: terms.deposit,
    p_currency: terms.currency,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function answerRental(
  // As it is on the screen of the owner.
  rental: Rental,
  accept: boolean,
  handoverNote = ""
): Promise<void> {
  const { error } = await supabase.rpc("answer_rental", {
    p_rental: rental.id,
    p_accept: accept,
    p_first_day: rental.first_day,
    p_last_day: rental.last_day,
    p_price_per_day: rental.price_per_day,
    p_deposit: rental.deposit,
    p_currency: rental.currency,
    p_handover_note: handoverNote,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function cancelRental(rentalId: string): Promise<void> {
  const { error } = await supabase.rpc("cancel_rental", { p_rental: rentalId });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

export async function saveHandoverNote(
  rentalId: string,
  note: string
): Promise<void> {
  const { error } = await supabase.rpc("set_rental_handover", {
    p_rental: rentalId,
    p_note: note,
  });
  if (error) {
    throw error;
  }
}

export async function advanceRental(
  rentalId: string,
  to: "active" | "returned" | "completed"
): Promise<void> {
  const { error } = await supabase.rpc("advance_rental", {
    p_rental: rentalId,
    p_to: to,
  });
  if (error) {
    throw error;
  }
  deliverNotifications();
}

/** Lent and not settled yet, or only agreed. */
export const isOpen = ({ status }: Pick<Rental, "status">): boolean =>
  ["pending", "approved", "active", "returned"].includes(status);

/** Whether it is this member's turn to do something. */
export function needsMe(
  rental: Pick<Rental, "status" | "owner_id" | "first_day" | "last_day">,
  userId: string,
  today: string
): boolean {
  if (rental.owner_id === userId) {
    return (
      rental.status === "pending" ||
      rental.status === "returned" ||
      (rental.status === "approved" && rental.first_day <= today)
    );
  }
  return rental.status === "active" && rental.last_day <= today;
}
