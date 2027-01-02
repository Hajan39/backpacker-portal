import type { User } from "@supabase/supabase-js";
import type { TFunction } from "i18next";

/**
 * Check if user's email is verified in Supabase
 * @param user - Supabase User object
 * @returns boolean indicating if email is verified
 */
export function isEmailVerified(user: User | null): boolean {
  return !!user?.email_confirmed_at;
}

/**
 * Get user's display name from Supabase user metadata
 * @param user - Supabase User object
 * @returns display name or undefined
 */
export function getUserDisplayName(user: User | null): string | undefined {
  return user?.user_metadata?.full_name;
}

type Named = { display_name?: string | null; name?: string | null };

/** What another member is called on the site, also without a name. */
export function shownName(
  t: TFunction,
  person: Named | null | undefined,
  loading = false
): string {
  return (
    person?.display_name ||
    person?.name ||
    (loading ? "…" : t("common.member", { ns: "translation" }))
  );
}
