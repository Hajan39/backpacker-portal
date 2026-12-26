import type { EmailOtpType } from "@supabase/supabase-js";
import { supabase } from "@/settings/supabase";

const KINDS: readonly string[] = ["email", "recovery", "email_change"];

/**
 * Signs in with the token of a link from our e-mails. Unlike the code of the
 * client it needs nothing from the browser that asked for the e-mail, so the
 * link works on another device too. Null: the address holds no such token.
 */
export async function openEmailLink(): Promise<{ ok: boolean } | null> {
  const url = new URL(window.location.href);
  const token = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") ?? "";
  if (!(token && KINDS.includes(type))) {
    return null;
  }
  // A token works once. A reload must not use it again.
  url.searchParams.delete("token_hash");
  url.searchParams.delete("type");
  window.history.replaceState(window.history.state, "", url);
  const { error } = await supabase.auth.verifyOtp({
    token_hash: token,
    type: type as EmailOtpType,
  });
  return { ok: !error };
}
