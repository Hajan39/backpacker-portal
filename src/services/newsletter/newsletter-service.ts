import i18n from "i18next";
import { askServer } from "@/services/ask-server";
import { supabase } from "@/settings/supabase";
import type { Json } from "@/types/database.types";

export type SubscribeResult =
  | "subscribed"
  /** Told about every address but the own one, whatever we know about it. */
  | "confirm"
  | "already"
  | "error";

/** What a subscriber wants to hear about; empty means every new job. */
export type NewsletterFilters = {
  q?: string;
  country?: string;
  category?: string;
  location?: string;
  perks?: string[];
};

function toResult(data: string | null): SubscribeResult {
  return data === "already" || data === "confirm" ? data : "subscribed";
}

/**
 * Store an email for job alerts / newsletter. Works for anonymous visitors.
 * Never throws. Anybody can type any address, so its owner confirms it by
 * e-mail, and only a member who types their own confirmed address learns more.
 */
export async function subscribeToNewsletter(
  email: string,
  source = "footer",
  filters?: NewsletterFilters
): Promise<SubscribeResult> {
  const args = { p_email: email.trim().toLowerCase(), p_source: source };
  // The database keeps string values only, so lists are comma-separated.
  const wanted = Object.fromEntries(
    Object.entries(filters ?? {})
      .map(([key, value]) => [
        key,
        Array.isArray(value) ? value.join(",") : value,
      ])
      .filter(([, value]) => value)
  );
  const hasFilters = Object.keys(wanted).length > 0;

  const { data, error } = await supabase.rpc(
    "subscribe_newsletter",
    hasFilters ? { ...args, p_filters: wanted as Json } : args
  );
  if (error) {
    return "error";
  }
  const result = toResult(data);
  if (result === "confirm") {
    const sent = await askServer("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: args.p_email,
        language: i18n.resolvedLanguage,
      }),
    }).catch(() => null);
    return sent?.ok ? "confirm" : "error";
  }
  return result;
}
