import i18n from "i18next";
import { supabase } from "@/settings/supabase";
import type { Json } from "@/types/database.types";

export type SubscribeResult =
  | "subscribed"
  /** Waits for the link in the confirmation e-mail. */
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
 * Duplicate emails are treated as success ("already"); an address that had
 * unsubscribed is subscribed again. Never throws.
 * Anybody can type any address, so its owner confirms it by e-mail.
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
    const sent = await fetch("/api/newsletter", {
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
