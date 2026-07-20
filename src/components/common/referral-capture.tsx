import { useEffect } from "react";
import { captureRefFromUrl } from "@/services/referrals/referrals-service";

/**
 * Captures a `?ref=` invite code from the landing URL into localStorage so it
 * survives the signup funnel. Renders nothing.
 */
export function ReferralCapture() {
  useEffect(() => {
    captureRefFromUrl();
  }, []);
  return null;
}
