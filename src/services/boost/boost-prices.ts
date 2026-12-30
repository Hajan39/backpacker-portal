import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";
import type { BoostKind } from "./boost-service";

/** Prices and discounts of promotion, for the administration: docs/boost.md. */
export type BoostPrice = Omit<Tables<"boost_prices">, "kind"> & {
  kind: BoostKind;
};
export type BoostDiscount = {
  id: string;
  code: string | null;
  percent: number;
  kind: BoostKind | null;
  people: number | null;
  ends_on: string | null;
  ended_at: string | null;
  used: number;
};
export type NewDiscount = Pick<
  BoostDiscount,
  "code" | "percent" | "kind" | "people" | "ends_on"
>;

export const CURRENCIES = ["CZK", "EUR", "GBP", "USD", "AUD", "NZD", "CAD"];

const PRICE_RE = /^(\d{1,5})(?:[.,](\d{1,2}))?$/;

/** "99,50" or "99.50" in cents; null when it is not a price. */
export function centsOf(text: string): number | null {
  const [whole, units = "", cents = ""] = text.trim().match(PRICE_RE) ?? [];
  const amount = Number(units) * 100 + Number(cents.padEnd(2, "0"));
  return whole && amount >= 100 ? amount : null;
}

/** No longer offered: ended by hand, after its last day or all used. */
export const isDiscountOver = (
  { ended_at, ends_on, people, used }: BoostDiscount,
  today = new Date().toISOString().slice(0, 10)
): boolean =>
  !!ended_at ||
  (!!ends_on && ends_on < today) ||
  (people !== null && used >= people);

export async function getBoostPrices(): Promise<BoostPrice[]> {
  const { data, error } = await supabase
    .from("boost_prices")
    .select("*")
    .order("kind", { ascending: false });
  if (error) {
    throw error;
  }
  return data as BoostPrice[];
}

export async function saveBoostPrice(price: BoostPrice): Promise<void> {
  const { error } = await supabase.rpc("admin_save_boost_price", {
    p_kind: price.kind,
    p_amount: price.amount,
    p_currency: price.currency,
    p_days: price.days,
    p_on_sale: price.on_sale,
    p_seen: price.updated_at,
  });
  if (error) {
    throw error;
  }
}

export async function getBoostDiscounts(): Promise<BoostDiscount[]> {
  const { data, error } = await supabase.rpc("admin_boost_discounts");
  if (error) {
    throw error;
  }
  return data as BoostDiscount[];
}

export async function addBoostDiscount(discount: NewDiscount): Promise<void> {
  const { error } = await supabase.rpc("admin_add_boost_discount", {
    p_percent: discount.percent,
    p_code: discount.code,
    p_kind: discount.kind,
    p_people: discount.people,
    p_ends_on: discount.ends_on,
  });
  if (error) {
    throw error;
  }
}

export async function endBoostDiscount(id: string): Promise<void> {
  const { error } = await supabase.rpc("admin_end_boost_discount", {
    p_id: id,
  });
  if (error) {
    throw error;
  }
}
