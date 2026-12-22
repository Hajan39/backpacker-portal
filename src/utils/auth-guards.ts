import { redirect } from "@tanstack/react-router";
import { supabase } from "@/settings/supabase";

/** A single leading slash, no backslashes or whitespace: stays on this site. */
const SAFE_NEXT_PATH = /^\/(?![/\\])[^\s\\]*$/;

export function getSafeNextPath(next: unknown): string | null {
  return typeof next === "string" && SAFE_NEXT_PATH.test(next) ? next : null;
}

type GuardContext = { location?: { href: string } };

/** Home page with the sign-in dialog open, remembering where to return. */
function loginRedirect({ location }: GuardContext) {
  const next = getSafeNextPath(location?.href);
  return redirect({
    to: "/",
    search: { login: 1, ...(next ? { next } : {}) } as never,
  });
}

/**
 * Auth guard for protected routes
 * Redirects to the sign-in dialog if the user is not authenticated
 */
export async function requireAuth(context: GuardContext = {}) {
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
    retries += 1;
  }

  // No session after retries - ask the visitor to sign in
  throw loginRedirect(context);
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

/**
 * Auth guard for admin-only routes
 * Redirects to homepage if user is not an admin
 */
export async function requireAdmin(context: GuardContext = {}) {
  // First ensure user is authenticated
  let retries = 0;
  const MAX_RETRIES = 10;
  const RETRY_DELAY = 100;

  let session: Awaited<
    ReturnType<typeof supabase.auth.getSession>
  >["data"]["session"] = null;

  while (retries < MAX_RETRIES) {
    const { data } = await supabase.auth.getSession();
    session = data.session;

    if (session) {
      break;
    }

    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
    retries += 1;
  }

  if (!session) {
    throw loginRedirect(context);
  }

  // Check if user is admin
  const { data: userProfile } = await supabase
    .from("users")
    .select("role")
    .eq("id", session.user.id)
    .single();

  if (userProfile?.role !== "ADMIN") {
    throw redirect({ to: "/" });
  }

  return { session, isAdmin: true };
}
