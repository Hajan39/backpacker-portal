import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";

export type AvailableOffer = {
  available: true;
  /** Test key of Stripe: no money, and only for moderators. */
  test: boolean;
  /** In cents. */
  amount: number;
  currency: string;
  days: number;
  vat: "included" | "none";
};
type BoostOffer = { available: false } | AvailableOffer;
export type BoostOrder = Tables<"boost_orders">;
export type BoostEvent = Tables<"boost_events">;

export const priceOf = (
  { amount, currency }: { amount: number; currency: string },
  locale: string
): string =>
  new Intl.NumberFormat(locale, { style: "currency", currency }).format(
    amount / 100
  );

/** Why paying is not possible now, as the server says it. */
export class BoostRefusal extends Error {}

/** What the signed-in member can buy; null while nothing is on sale. */
export async function getBoostOffer(): Promise<AvailableOffer | null> {
  const offer = await loadOffer();
  if (!offer.available) {
    return null;
  }
  if (!offer.test) {
    return offer;
  }
  // A trial is for moderators; the server refuses everybody else.
  const { data } = await supabase.auth.getUser();
  const { data: user } = await supabase
    .from("users")
    .select("role")
    .eq("id", data.user?.id ?? "")
    .maybeSingle();
  return user?.role === "ADMIN" ? offer : null;
}

async function loadOffer(): Promise<BoostOffer> {
  const response = await fetch("/api/boost");
  const isJson = response.headers.get("content-type")?.includes("json");
  return response.ok && isJson
    ? ((await response.json()) as BoostOffer)
    : { available: false };
}

async function ask(body: object): Promise<{ url?: string; payment?: string }> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch("/api/boost", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const answer = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new BoostRefusal(answer.error ?? "failed");
  }
  return answer;
}

/** The address of Stripe where the seller pays. */
export async function startBoost(listing: string): Promise<string> {
  const { url } = await ask({ listing, agreed: true });
  if (!url) {
    throw new BoostRefusal("failed");
  }
  return url;
}

/** The server asks Stripe about the order: for its buyer and moderators. */
export const checkBoostOrder = async (order: string): Promise<string> =>
  (await ask({ order })).payment ?? "";

export async function boostOrdersOf(listing: string): Promise<BoostOrder[]> {
  const { data, error } = await supabase
    .from("boost_orders")
    .select("*")
    .eq("listing_id", listing)
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) {
    throw error;
  }
  return data;
}

const UNDECIDED = ["pending", "processing"];

/**
 * The orders as Stripe sees them now. A message from Stripe may be late or
 * never come, and whoever paid must not wait for it.
 */
export async function currentBoostOrders(
  listing: string
): Promise<BoostOrder[]> {
  const orders = await boostOrdersOf(listing);
  const [newest] = orders;
  if (!(newest?.session_id && UNDECIDED.includes(newest.payment))) {
    return orders;
  }
  const payment = await checkBoostOrder(newest.id).catch(() => newest.payment);
  return payment === newest.payment ? orders : await boostOrdersOf(listing);
}

export async function allBoostOrders(): Promise<
  (BoostOrder & { boost_events: BoostEvent[] })[]
> {
  const { data, error } = await supabase
    .from("boost_orders")
    .select("*, boost_events(*)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    throw error;
  }
  return data;
}

const HOUR = 3_600_000;

/** Orders somebody has to look at, and why. */
export function boostTrouble(
  order: BoostOrder & { boost_events?: BoostEvent[] },
  now = Date.now()
) {
  const age = now - Date.parse(order.created_at);
  if (order.problem === "amount") {
    return "Paid a different amount. Not promoted, return the money.";
  }
  if (order.problem) {
    return "Paid, but the advert was not on sale. Not promoted, return the money.";
  }
  if (order.payment === "disputed") {
    return "The bank disputes the payment. Answer in Stripe.";
  }
  if (order.payment === "paid" && order.refunded_amount > 0) {
    return "Part of the money was returned; the promotion runs on.";
  }
  if (
    order.payment === "paid" &&
    order.boost_events?.length === 0 &&
    age > HOUR
  ) {
    return "Paid, but Stripe never sent a message. Check the address and the secret of the webhook, refunds depend on it.";
  }
  if (order.payment === "pending" && age > 2 * HOUR) {
    return "No word from Stripe. Compare with Stripe.";
  }
  if (order.payment === "processing" && age > 7 * 24 * HOUR) {
    return "The payment takes too long. Compare with Stripe.";
  }
  return null;
}
