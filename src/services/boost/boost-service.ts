import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";

export type BoostKind = "listing" | "job";
export type AvailableOffer = {
  /** Test key of Stripe: no money, and only for moderators. */
  test: boolean;
  /** In cents. */
  amount: number;
  currency: string;
  days: number;
  vat: "included" | "none";
};
/** The price for the signed-in member, with a discount if there is one. */
export type BoostQuote = AvailableOffer & {
  full_amount: number;
  percent: number;
  /** False when the code is not one this member can use. */
  code_ok: boolean;
  /** Too many codes were tried, so this one was not looked up. */
  code_wait?: boolean;
  /** Somebody who has a code can use it. */
  codes: boolean;
};
type BoostOffer = (
  | { available: false }
  | (AvailableOffer & { available: true })
) & { job?: AvailableOffer };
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
export async function getBoostOffer(
  kind: BoostKind = "listing"
): Promise<AvailableOffer | null> {
  const all = await loadOffer();
  const listing = all.available ? all : null;
  const offer = kind === "job" ? (all.job ?? null) : listing;
  if (!offer) {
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

async function ask<T = { url?: string; payment?: string }>(
  body: object
): Promise<T> {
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

type Item = { kind: BoostKind; id: string; code?: string };

export const quoteBoost = ({ kind, id, code }: Item): Promise<BoostQuote> =>
  ask<BoostQuote>({ [kind]: id, code, quote: true });

/**
 * Where the owner goes to pay the price they saw, or back here when it costs
 * nothing.
 */
export async function startBoost(
  { kind, id, code }: Item,
  amount: number
): Promise<string> {
  const { url } = await ask({ [kind]: id, code, amount, agreed: true });
  if (!url) {
    throw new BoostRefusal("failed");
  }
  return url;
}

/** The server asks Stripe about the order: for its buyer and moderators. */
export const checkBoostOrder = async (order: string): Promise<string> =>
  (await ask({ order })).payment ?? "";

export async function boostOrdersOf(
  kind: BoostKind,
  id: string
): Promise<BoostOrder[]> {
  const { data, error } = await supabase
    .from("boost_orders")
    .select("*")
    .eq(kind === "job" ? "job_id" : "listing_id", id)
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
  kind: BoostKind,
  id: string
): Promise<BoostOrder[]> {
  const orders = await boostOrdersOf(kind, id);
  const [newest] = orders;
  if (!(newest?.session_id && UNDECIDED.includes(newest.payment))) {
    return orders;
  }
  const payment = await checkBoostOrder(newest.id).catch(() => newest.payment);
  return payment === newest.payment ? orders : await boostOrdersOf(kind, id);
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
    return "Zaplacená jiná částka. Inzerát se nezvýraznil, vraťte peníze.";
  }
  if (order.problem) {
    return order.kind === "job"
      ? "Zaplaceno, ale práce nebyla na webu. Nezvýraznila se, vraťte peníze."
      : "Zaplaceno, ale inzerát nebyl v prodeji. Nezvýraznil se, vraťte peníze.";
  }
  if (order.payment === "disputed") {
    return "Banka platbu zpochybnila. Odpovězte ve Stripe.";
  }
  if (order.payment === "paid" && order.refunded_amount > 0) {
    return "Vrátila se část peněz, zvýraznění běží dál.";
  }
  if (
    order.payment === "paid" &&
    // What was free never went to Stripe.
    order.amount > 0 &&
    order.boost_events?.length === 0 &&
    age > HOUR
  ) {
    return "Zaplaceno, ale Stripe neposlal zprávu. Zkontrolujte adresu a klíč webhooku, závisí na něm vracení peněz.";
  }
  if (order.payment === "pending" && age > 2 * HOUR) {
    return "Stripe se neozval. Porovnejte objednávku se Stripe.";
  }
  if (order.payment === "processing" && age > 7 * 24 * HOUR) {
    return "Platba trvá moc dlouho. Porovnejte objednávku se Stripe.";
  }
  return null;
}
