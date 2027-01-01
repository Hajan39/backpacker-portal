import { supabase } from "@/settings/supabase";

/**
 * Google shows the address it sends people back to. Without this it is the one
 * of Supabase; here Google answers to our own page, which hands the answer to
 * Supabase. Off until VITE_GOOGLE_CLIENT_ID is set.
 */
const CLIENT_ID: string | undefined = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const PAGE = "/auth/google";
const KEY = "google-sign-in-nonce";
const NONCE_BYTES = 32;

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

/**
 * Where to send the visitor; null when it is off or the browser keeps nothing.
 *
 * Google writes the hash of the nonce into its answer and Supabase wants the
 * nonce itself, which never leaves this tab before that. An answer somebody
 * else got, or one that leaked from the address, is therefore of no use.
 */
export async function googleAddress(): Promise<string | null> {
  if (!CLIENT_ID) {
    return null;
  }
  const nonce = hex(crypto.getRandomValues(new Uint8Array(NONCE_BYTES)));
  try {
    sessionStorage.setItem(KEY, nonce);
  } catch {
    return null;
  }
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(nonce)
  );
  const address = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  address.search = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: `${window.location.origin}${PAGE}`,
    response_type: "id_token",
    scope: "openid email profile",
    nonce: hex(new Uint8Array(hash)),
    prompt: "select_account",
    hl: document.documentElement.lang,
  }).toString();
  return address.href;
}

/** Signs in with the answer of Google in the address. Null: there is none. */
export async function openGoogleAnswer(): Promise<{ ok: boolean } | null> {
  if (window.location.pathname !== PAGE) {
    return null;
  }
  const answer = new URLSearchParams(window.location.hash.slice(1));
  if (!(answer.has("id_token") || answer.has("error"))) {
    return null;
  }
  // An answer works once. A reload must not use it again.
  window.history.replaceState(window.history.state, "", PAGE);
  const token = answer.get("id_token");
  const nonce = takeNonce();
  if (!(token && nonce)) {
    return { ok: false };
  }
  const { error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token,
    nonce,
  });
  if (error) {
    console.error("Google sign in error:", error);
  }
  return { ok: !error };
}

function takeNonce(): string | null {
  try {
    const nonce = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return nonce;
  } catch {
    return null;
  }
}
