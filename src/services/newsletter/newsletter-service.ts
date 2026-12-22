import { supabase } from "@/settings/supabase";
import type { TablesInsert } from "@/types/database.types";

export type SubscribeResult = "subscribed" | "already" | "error";

// Function not found: its migration has not been applied yet.
const MISSING_FUNCTION = "PGRST202";

// `subscribe_newsletter` is not in the generated database types yet.
type UntypedRpc = {
  rpc: (
    fn: string,
    args: Record<string, unknown>
  ) => PromiseLike<{ data: unknown; error: { code?: string } | null }>;
};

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

/**
 * Store an email for job alerts / newsletter. Works for anonymous visitors.
 * Duplicate emails are treated as success ("already"); an address that had
 * unsubscribed is subscribed again. Never throws.
 */
export async function subscribeToNewsletter(
  email: string,
  source = "footer"
): Promise<SubscribeResult> {
  const clean = email.trim().toLowerCase();

  const { data, error } = await (supabase as unknown as UntypedRpc).rpc(
    "subscribe_newsletter",
    { p_email: clean, p_source: source }
  );

  if (error) {
    return error.code === MISSING_FUNCTION
      ? insertSubscriber(clean, source)
      : "error";
  }
  return data === "already" ? "already" : "subscribed";
}
