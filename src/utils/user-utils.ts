import type { User } from "@supabase/supabase-js";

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
