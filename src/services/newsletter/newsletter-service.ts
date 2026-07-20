import { supabase } from "@/settings/supabase";
import type { TablesInsert } from "@/types/database.types";

export type SubscribeResult = "subscribed" | "already" | "error";

/**
 * Store an email for job alerts / newsletter. Works for anonymous visitors.
 * Duplicate emails are treated as success ("already"). Never throws.
 */
export async function subscribeToNewsletter(
  email: string,
  source = "footer"
): Promise<SubscribeResult> {
  const clean = email.trim().toLowerCase();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const row: TablesInsert<"newsletter_subscribers"> = {
    email: clean,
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
