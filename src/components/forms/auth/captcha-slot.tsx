import { isCaptchaOn } from "@/services/auth/captcha";

/** Where the check appears if the visitor has to do something. */
export const CaptchaSlot = () =>
  isCaptchaOn ? <div className="empty:hidden" data-captcha /> : null;
