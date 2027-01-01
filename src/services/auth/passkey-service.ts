import type { AuthError } from "@supabase/supabase-js";
import { isApp } from "@/settings/platform";
import { supabase } from "@/settings/supabase";
import { getCaptchaToken } from "./captcha";

/**
 * Passkeys, next to the password, Google and the code. Supabase calls them
 * experimental. Supabase has to have them switched on first, see docs/passkeys.md.
 * A passkey belongs to the address of the website, which the app does not have.
 */
export const passkeysOn = import.meta.env.VITE_PASSKEYS !== "0" && !isApp;

/** Offered only where the browser can do it. */
export const canUsePasskeys = () =>
  passkeysOn &&
  typeof window !== "undefined" &&
  "PublicKeyCredential" in window;

export type Passkey = {
  id: string;
  /** What Supabase knows about its maker, such as "iCloud Keychain". */
  name: string | null;
  created: string;
};

/** An error of Supabase or of the browser; both say what happened in `code`. */
type Problem = Pick<AuthError, "message"> & { code?: string; name: string };

const REFUSED = new Set(["NotAllowedError", "AbortError"]);

/** The member closed the window of the browser, or has no passkey here. */
export const isCancelled = (error: unknown): boolean => {
  const { code, name } = (error ?? {}) as Partial<Problem>;
  return code === "ERROR_CEREMONY_ABORTED" || REFUSED.has(name ?? "");
};

export const isAlreadyHere = (error: unknown): boolean =>
  (error as Partial<Problem> | null)?.code ===
  "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED";

export async function signInWithPasskey(): Promise<{ error: Problem | null }> {
  const { error } = await supabase.auth.signInWithPasskey({
    options: { captchaToken: await getCaptchaToken() },
  });
  return { error };
}

export async function listPasskeys(): Promise<Passkey[]> {
  const { data, error } = await supabase.auth.passkey.list();
  if (error) {
    throw error;
  }
  return data.map(({ id, friendly_name, created_at }) => ({
    id,
    name: friendly_name || null,
    created: created_at,
  }));
}

export async function addPasskey(): Promise<void> {
  const { error } = await supabase.auth.registerPasskey();
  if (error) {
    throw error;
  }
}

export async function removePasskey(passkeyId: string): Promise<void> {
  const { error } = await supabase.auth.passkey.delete({ passkeyId });
  if (error) {
    throw error;
  }
}
