import { serverUrl } from "@/settings/platform";
import { supabase } from "@/settings/supabase";
import type { Tables } from "@/types/database.types";

export type MemberNotification = Tables<"member_notifications">;

const LIST_LIMIT = 50;
// api/notify waits a few seconds before it looks for work, so one call also
// covers whatever else happens within this time.
const COVERED_MS = 3000;
let lastCall = 0;

/**
 * Ask the server to e-mail and push what the last action caused. Which
 * notifications exist is decided by the database; a failure here only means
 * that they go out with the daily run.
 */
export function deliverNotifications(): void {
  const now = Date.now();
  if (now - lastCall < COVERED_MS) {
    return;
  }
  lastCall = now;
  void (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        await fetch(serverUrl("/api/notify"), {
          method: "POST",
          headers: { Authorization: `Bearer ${data.session.access_token}` },
          keepalive: true,
        });
      }
    } catch {
      // The daily run picks it up.
    }
  })();
}

export async function listNotifications(
  userId: string
): Promise<MemberNotification[]> {
  const { data, error } = await supabase
    .from("member_notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) {
    throw new Error(`Failed to load notifications: ${error.message}`);
  }
  return data;
}

/** Mark the given notifications as read, or all of them. */
export async function markNotificationsRead(
  userId: string,
  ids?: string[]
): Promise<void> {
  let query = supabase
    .from("member_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
  if (ids) {
    query = query.in("id", ids);
  }
  const { error } = await query;
  if (error) {
    throw new Error(`Failed to mark notifications as read: ${error.message}`);
  }
}

/** Notification e-mails are written in the language the member reads. */
export async function saveContactLanguage(
  userId: string,
  language: string
): Promise<void> {
  const { error } = await supabase
    .from("member_contact")
    .upsert({ user_id: userId, language }, { onConflict: "user_id" });
  if (error) {
    console.warn("Failed to save the e-mail language:", error.message);
  }
}
