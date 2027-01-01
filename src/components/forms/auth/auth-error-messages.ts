type Translate = (key: string, fallback: string) => string;

type AuthErrorLike = { code?: string; message?: string } | null | undefined;

const KNOWN_ERRORS = [
  {
    codes: ["invalid_credentials"],
    pattern: /invalid login credentials/i,
    key: "auth.errors.invalidCredentials",
    fallback: "Incorrect email or password.",
  },
  {
    codes: ["email_not_confirmed"],
    pattern: /email not confirmed/i,
    key: "auth.errors.emailNotConfirmed",
    fallback: "Please confirm your email address before signing in.",
  },
  {
    codes: ["user_already_exists", "email_exists"],
    pattern: /already (been )?registered/i,
    key: "auth.errors.userAlreadyRegistered",
    fallback: "An account with this email already exists.",
  },
  {
    codes: ["over_request_rate_limit", "over_email_send_rate_limit"],
    pattern: /rate limit|only request this after|too many requests/i,
    key: "auth.errors.rateLimit",
    fallback: "Too many requests. Please wait a moment and try again.",
  },
  {
    codes: ["captcha_failed"],
    pattern: /captcha/i,
    key: "auth.errors.captchaFailed",
    fallback:
      "We could not verify that you are not a robot. Please try again, or turn off your ad blocker.",
  },
  {
    codes: ["same_password"],
    pattern: /should be different from the old/i,
    key: "auth.errors.samePassword",
    fallback: "The new password must differ from the current one.",
  },
  {
    codes: ["mfa_verification_failed"],
    pattern: /invalid totp/i,
    key: "auth.errors.wrongCode",
    fallback: "The code is not right. Enter the one the app shows now.",
  },
  {
    codes: ["otp_expired"],
    pattern: /token has expired/i,
    key: "auth.errors.codeExpired",
    fallback: "The code is not right or no longer works.",
  },
  {
    codes: ["weak_password"],
    pattern: /password should|weak password/i,
    key: "auth.errors.weakPassword",
    fallback:
      "This password is weak or known from a data leak. Please choose another one.",
  },
] as const;

/** Translated message for a Supabase auth error, or `fallback` if unknown. */
export function getAuthErrorMessage(
  error: unknown,
  t: Translate,
  fallback: string
): string {
  const { code, message } = (error as AuthErrorLike) ?? {};
  const known = KNOWN_ERRORS.find(
    (entry) =>
      (entry.codes as readonly string[]).includes(code ?? "") ||
      entry.pattern.test(message ?? "")
  );
  return known ? t(known.key, known.fallback) : fallback;
}
