import { type Mail, mailService, sendMails } from "./_mail.js";
import { type SignInKind, signInLetter } from "./_mail-letters.js";
import { mailTexts } from "./_mail-texts.js";
import { notificationTexts } from "./_notification-texts.js";

/**
 * The "Send Email" hook of Supabase Auth: with it switched on, Supabase asks us
 * to send the e-mails for registration, a forgotten password, a new address and a
 * code to sign in.
 * Without it Supabase sends them itself from supabase/templates.
 *
 * Only Supabase knows the secret, so the signature is the whole protection. What
 * is in the e-mail signs somebody in: never log the request.
 */

const SITE = "https://www.backpackerportal.com";
const MAX_AGE_S = 300;
const SECRET_PREFIX = /^v1,whsec_/;

type AuthRequest = {
  user: {
    email?: string;
    new_email?: string;
    user_metadata?: { language?: unknown } | null;
  };
  email_data: {
    email_action_type: string;
    token?: string;
    token_hash: string;
    token_hash_new?: string;
  };
};

const KINDS: Record<string, SignInKind> = {
  signup: "confirmation",
  recovery: "recovery",
  email_change: "email_change",
  magiclink: "magic_link",
};
const LINKS: Record<Exclude<SignInKind, "magic_link">, string> = {
  confirmation: "/auth/callback?type=email&token_hash=",
  recovery: "/auth/reset-password?type=recovery&token_hash=",
  email_change: "/auth/callback?type=email_change&token_hash=",
};

export const signInMailReady = (): boolean =>
  Boolean(process.env.SEND_EMAIL_HOOK_SECRET);

const bytes = (base64: string) =>
  Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

/** Signed as https://www.standardwebhooks.com describes. */
async function signed(req: Request, body: string): Promise<boolean> {
  const id = req.headers.get("webhook-id");
  const time = req.headers.get("webhook-timestamp");
  const signatures = req.headers.get("webhook-signature");
  if (
    !(
      id &&
      time &&
      signatures &&
      Math.abs(Date.now() / 1000 - Number(time)) <= MAX_AGE_S
    )
  ) {
    return false;
  }
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      bytes(
        (process.env.SEND_EMAIL_HOOK_SECRET ?? "")
          .trim()
          .replace(SECRET_PREFIX, "")
      ),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const content = new TextEncoder().encode(`${id}.${time}.${body}`);
    const checks = await Promise.all(
      signatures
        .split(" ")
        .filter((signature) => signature.startsWith("v1,"))
        .map((signature) =>
          crypto.subtle.verify("HMAC", key, bytes(signature.slice(3)), content)
        )
    );
    return checks.includes(true);
  } catch {
    // Something in it is not base64.
    return false;
  }
}

/** Supabase shows the member that it failed, and they can ask again. */
const refuse = (status: number, message: string): Response =>
  Response.json({ error: { http_code: status, message } }, { status });

async function letters({
  user,
  email_data: data,
}: AuthRequest): Promise<Mail[]> {
  const kind = KINDS[data.email_action_type];
  const own = user.user_metadata?.language;
  const language =
    typeof own === "string" && Object.hasOwn(notificationTexts, own)
      ? own
      : "en";
  const texts = (await mailTexts())(language);
  const change = { from: user.email ?? "", to: user.new_email ?? "" };
  const letter = (to: string | undefined, token: string | undefined) =>
    to && token
      ? [
          signInLetter(
            kind,
            to,
            language,
            texts,
            kind === "magic_link"
              ? { code: token }
              : { url: SITE + LINKS[kind] + encodeURIComponent(token) },
            change
          ),
        ]
      : [];
  // Named the other way round by Supabase: token_hash_new is for the old address.
  return kind === "email_change"
    ? [
        ...letter(user.new_email, data.token_hash),
        ...letter(user.email, data.token_hash_new),
      ]
    : letter(user.email, kind === "magic_link" ? data.token : data.token_hash);
}

export async function signInMail(req: Request): Promise<Response> {
  if (!(signInMailReady() && mailService())) {
    return refuse(503, "Not configured");
  }
  const body = await req.text();
  if (!(await signed(req, body))) {
    return refuse(401, "Wrong signature");
  }
  try {
    const request = JSON.parse(body) as AuthRequest;
    const type = request.email_data?.email_action_type;
    if (!Object.hasOwn(KINDS, type)) {
      console.error(`Sign-in e-mail of an unknown kind: ${type}`);
      return refuse(422, "Unknown kind of e-mail");
    }
    const mails = await letters(request);
    const accepted = await sendMails(mails);
    return mails.length > 0 && accepted.every(Boolean)
      ? Response.json({})
      : refuse(500, "The e-mail was not sent");
  } catch (error) {
    console.error("Sign-in e-mail failed:", error);
    return refuse(500, "The e-mail was not sent");
  }
}
