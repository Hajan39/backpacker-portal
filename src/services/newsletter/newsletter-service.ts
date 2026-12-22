import { supabase } from "@/settings/supabase";
import type { Json, TablesInsert } from "@/types/database.types";

export type SubscribeResult =
  | "subscribed"
  /** Subscribed, but the chosen filters could not be stored. */
  | "subscribed_unfiltered"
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

// Function not found: its migration has not been applied yet.
const MISSING_FUNCTION = "PGRST202";

async function insertSubscriber(
  email: string,
  source: string
): Promise<SubscribeResult> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const row: TablesInsert<"newsletter_subscribers"> = {
    email,
    source,
    user_id: user?.id ?? null,
  };

  const { error } = await supabase.from("newsletter_subscribers").insert(row);

  if (error) {
    // 23505 = unique_violation → already subscribed, which is a success.
    return error.code === "23505" ? "already" : "error";
  }
  return "subscribed";
}

function toResult(data: string | null): SubscribeResult {
  return data === "already" ? "already" : "subscribed";
}

/**
 * Store an email for job alerts / newsletter. Works for anonymous visitors.
 * Duplicate emails are treated as success ("already"); an address that had
 * unsubscribed is subscribed again. Never throws.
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

  let response = await supabase.rpc(
    "subscribe_newsletter",
    hasFilters ? { ...args, p_filters: wanted as Json } : args
  );
  let filtersDropped = false;
  // The three-argument version is not deployed yet.
  if (response.error?.code === MISSING_FUNCTION && hasFilters) {
    filtersDropped = true;
    response = await supabase.rpc("subscribe_newsletter", args);
  }

  const { data, error } = response;
  let result: SubscribeResult;
  if (!error) {
    result = toResult(data);
  } else if (error.code === MISSING_FUNCTION) {
    result = await insertSubscriber(args.p_email, source);
    filtersDropped = hasFilters;
  } else {
    return "error";
  }
  return result === "subscribed" && filtersDropped
    ? "subscribed_unfiltered"
    : result;
}
