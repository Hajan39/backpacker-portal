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

/**
 * Record attribution for a freshly-created user. Best-effort and never throws:
 * a failure must not affect signup. Cleared after one attempt so an invalid
 * code can't retry forever.
 */
export async function recordReferralForNewUser(
  newUserId: string
): Promise<void> {
  const code = getStoredRef();
  if (!code || code === newUserId) {
    return;
  }
  try {
    await supabase.from("referrals").insert({
      referrer_id: code,
      referred_user_id: newUserId,
      code,
    });
  } catch {
    // FK/permission/network error — attribution is best-effort.
  } finally {
    clearStoredRef();
  }
}

/** Build the current user's shareable invite link (with UTM for GA4). */
export function buildInviteUrl(userId: string): string {
  const origin =
    typeof window === "undefined"
      ? "https://www.backpackerportal.com"
      : window.location.origin;
  const u = new URL("/", origin);
  u.searchParams.set("ref", userId);
  u.searchParams.set("utm_source", "referral");
  u.searchParams.set("utm_medium", "invite");
  u.searchParams.set("utm_campaign", "referral");
  return u.toString();
}

/** Status tiers earned by inviting travelers (presentation-only gamification). */
export const REFERRAL_TIERS = [
  { key: "scout", emoji: "🧭", min: 1 },
  { key: "ambassador", emoji: "🎖️", min: 3 },
  { key: "legend", emoji: "🏆", min: 10 },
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

/** How many people this user has successfully invited. */
export async function getMyReferralCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from("referrals")
    .select("*", { count: "exact", head: true })
    .eq("referrer_id", userId);
  return error ? 0 : (count ?? 0);
}
