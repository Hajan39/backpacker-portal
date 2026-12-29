import { SITE } from "@/settings/app-addresses";
import { siteOrigin } from "@/settings/platform";
import { supabase } from "@/settings/supabase";

/**
 * Referral attribution. Invite links look like:
 *   https://www.backpackerportal.com/?ref=<referrer user id>
 * The code is captured on landing, kept in localStorage through the signup
 * funnel, and recorded once the invited user's profile is created.
 */

const REF_STORAGE_KEY = "bp_ref";
const REF_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type StoredRef = { code: string; ts: number };

/** Read `?ref=` from the current URL and persist it (called once on landing). */
export function captureRefFromUrl(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (!(code && UUID_RE.test(code))) {
      return;
    }
    // Don't overwrite an earlier, still-valid referral.
    if (getStoredRef()) {
      return;
    }
    const payload: StoredRef = { code, ts: Date.now() };
    window.localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // localStorage unavailable — ignore.
  }
}

export function getStoredRef(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as StoredRef;
    if (!parsed?.code || Date.now() - parsed.ts > REF_TTL_MS) {
      window.localStorage.removeItem(REF_STORAGE_KEY);
      return null;
    }
    return parsed.code;
  } catch {
    return null;
  }
}

function clearStoredRef(): void {
  try {
    window.localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // ignore
  }
}

const NEW_ACCOUNT_MS = 1000 * 60 * 60 * 24 * 14;

/**
 * Tells the server who invited a new member. The code is in this browser, or
 * in the account when the e-mail was confirmed on another device. The server
 * decides whether it counts. Never throws: signing in must not depend on it.
 */
export async function acceptInvite(user: {
  created_at: string;
  user_metadata?: { invited_by?: unknown };
}): Promise<void> {
  const code = getStoredRef() ?? user.user_metadata?.invited_by;
  if (typeof code !== "string" || !UUID_RE.test(code)) {
    return;
  }
  if (Date.now() - Date.parse(user.created_at) > NEW_ACCOUNT_MS) {
    clearStoredRef();
    return;
  }
  try {
    const { error } = await supabase.rpc("accept_invite", { p_code: code });
    // Kept when the server could not be reached; the next sign-in tries again.
    if (!error) {
      clearStoredRef();
    }
  } catch {
    // Offline.
  }
}

/** Build the current user's shareable invite link (with UTM for GA4). */
export function buildInviteUrl(userId: string): string {
  const origin = typeof window === "undefined" ? SITE : siteOrigin();
  const u = new URL("/", origin);
  u.searchParams.set("ref", userId);
  u.searchParams.set("utm_source", "referral");
  u.searchParams.set("utm_medium", "invite");
  u.searchParams.set("utm_campaign", "referral");
  return u.toString();
}

/** Status tiers earned by inviting travelers (presentation-only gamification). */
export const REFERRAL_TIERS = [
  { key: "scout", min: 1 },
  { key: "ambassador", min: 3 },
  { key: "legend", min: 10 },
] as const;

export type ReferralTier = (typeof REFERRAL_TIERS)[number];

export type ReferralProgressInfo = {
  current: ReferralTier | null;
  next: ReferralTier | null;
  remaining: number;
};

/** Given a referral count, return the earned tier and progress to the next. */
export function referralProgress(count: number): ReferralProgressInfo {
  let current: ReferralTier | null = null;
  let next: ReferralTier | null = null;
  for (const tier of REFERRAL_TIERS) {
    if (count >= tier.min) {
      current = tier;
    } else {
      next = tier;
      break;
    }
  }
  return { current, next, remaining: next ? next.min - count : 0 };
}

/**
 * Public referral count for ANY user via a SECURITY DEFINER function, so a
 * profile can show a referral badge without exposing the underlying rows.
 */
export async function getReferralCountRpc(userId: string): Promise<number> {
  const { data, error } = await supabase.rpc("get_referral_count", {
    uid: userId,
  });
  return error || typeof data !== "number" ? 0 : data;
}

export type InviteCounts = { joined: number; counted: number };

/** Who signed up through my link, and how many of them did something. */
export async function getMyInvites(userId: string): Promise<InviteCounts> {
  const { data, error } = await supabase
    .from("referrals")
    .select("qualified_at")
    .eq("referrer_id", userId);
  if (error) {
    throw error;
  }
  return {
    joined: data.length,
    counted: data.filter(({ qualified_at }) => qualified_at).length,
  };
}

/** The first name of who sent the link; null when their profile is hidden. */
export async function getInviterName(code: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("get_user_profile", {
    p_user_id: code,
  });
  const [profile] = error ? [] : data;
  const name = profile?.display_name || profile?.name;
  return name?.trim().split(" ")[0] || null;
}
