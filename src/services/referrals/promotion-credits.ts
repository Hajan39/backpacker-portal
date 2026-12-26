import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";

export type PromotionCredit = Pick<
  Tables<"promotion_credits">,
  "id" | "days" | "expires_at"
>;

/** Free promotion that can still be used, the one that ends first at the top. */
export async function getPromotionCredits(): Promise<PromotionCredit[]> {
  const { data, error } = await supabase
    .from("promotion_credits")
    .select("id, days, expires_at")
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("expires_at")
    .order("days");
  if (error) {
    throw error;
  }
  return data;
}

export async function spendPromotionCredit(
  credit: string,
  listing: string
): Promise<void> {
  const { error } = await supabase.rpc("use_promotion_credit", {
    p_credit: credit,
    p_listing: listing,
  });
  if (error) {
    throw error;
  }
}

/** "7 days" in the language of the page, with the right plural. */
export const daysText = (days: number, language: string): string =>
  new Intl.NumberFormat(language, {
    style: "unit",
    unit: "day",
    unitDisplay: "long",
  }).format(days);
