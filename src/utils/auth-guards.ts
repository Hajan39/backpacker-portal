import { redirect } from "@tanstack/react-router";
import { supabase } from "@/settings/supabase";

/**
 * Auth guard for protected routes
 * Redirects to homepage if user is not authenticated
 */
export async function requireAuth() {
  // Wait for auth to initialize
  let retries = 0;
  const MAX_RETRIES = 10;
  const RETRY_DELAY = 100;

  while (retries < MAX_RETRIES) {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      return { session };
    }

    // Wait a bit for auth context to initialize
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
    retries++;
  }

  // No session after retries - redirect to home
  throw redirect({ to: "/" });
}

/**
 * Auth guard that allows access only for unauthenticated users
 * Useful for login/register pages
 */
export async function requireGuest() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session) {
    throw redirect({ to: "/me/profile" });
  }
}
