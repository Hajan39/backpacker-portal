import type { ServerState } from "../src/services/admin/setup-state.js";
import { boostSetup, PRICES, type Price } from "./_boost-settings.js";
import { mailState } from "./_mail.js";
import { rows } from "./_member.js";
import { isPair } from "./_push.js";
import { readServiceAccount } from "./_push-app.js";
import { signInMailReady } from "./_sign-in-mail.js";

/**
 * What the owner still has to set up, for /admin/setup. Only whether a thing
 * is there; never a value. What could not be found out is null, so that the
 * page does not claim anything.
 */

const TIMEOUT_MS = 8000;

/**
 * Whether signing in is refused without a check against robots. Asked with an
 * address that cannot exist, so no account is touched.
 */
async function captchaEnforced(): Promise<boolean | null> {
  try {
    const res = await fetch(
      `${process.env.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: process.env.VITE_SUPABASE_ANON_KEY ?? "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "setup-overview@example.invalid",
          password: crypto.randomUUID(),
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    const { error_code: code } = (await res.json()) as { error_code?: string };
    if (code === "captcha_failed") {
      return true;
    }
    return code === "invalid_credentials" ? false : null;
  } catch {
    return null;
  }
}

const orNull = <T>(query: Promise<T>): Promise<T | null> =>
  query.catch(() => null);

export async function setupState(): Promise<ServerState> {
  const [enforced, mail, testAdverts, jobs, prices] = await Promise.all([
    captchaEnforced(),
    mailState(),
    orNull(
      rows<{ id: string; title: string }>(
        "listings?status=eq.for_sale&title=ilike.test*&select=id,title&limit=5"
      )
    ),
    orNull(
      rows<{ created_at: string }>(
        "jobs?select=created_at&order=created_at.desc&limit=1"
      )
    ),
    orNull(rows<Price>(PRICES)),
  ]);
  return {
    captcha: {
      siteKey: Boolean(process.env.VITE_TURNSTILE_SITE_KEY),
      enforced,
    },
    mail,
    signInMail: signInMailReady(),
    adminEmail: Boolean(process.env.ADMIN_EMAIL),
    cron: Boolean(process.env.CRON_SECRET),
    push: await isPair(
      process.env.VITE_VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    ),
    appPush: readServiceAccount() !== null,
    boost: boostSetup(prices ?? []),
    testAdverts,
    newestJob: jobs ? (jobs[0]?.created_at ?? null) : null,
  };
}
