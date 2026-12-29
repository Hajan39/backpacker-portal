import { Browser } from "@capacitor/browser";
import type { OAuthResponse } from "@supabase/supabase-js";
import { supabase } from "@/settings/supabase";
import { GOOGLE_RETURN } from "./links";

/**
 * Google refuses to sign anybody in inside a WebView, so its page opens in the
 * browser of the phone. It returns with a code that only this app can exchange:
 * the secret for it stays here.
 */
export async function signInWithGoogleInBrowser(): Promise<OAuthResponse> {
  const result = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: GOOGLE_RETURN,
      skipBrowserRedirect: true,
      queryParams: { access_type: "offline", prompt: "consent" },
    },
  });
  if (result.data.url) {
    await Browser.open({ url: result.data.url });
  }
  return result;
}
