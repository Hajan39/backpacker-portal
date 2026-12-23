import { escapeHtml } from "./_jobs.js";
import { notificationTexts } from "./_notification-texts.js";
import { page } from "./_page.js";
import { checkRateLimit, cleanupStore } from "./_rate-limit.js";

export const config = {
  runtime: "edge",
};

/**
 * Confirmation of a newsletter address, so that nobody can sign up others.
 *
 *   POST { email, language }   send the confirmation, at most once a day
 *   GET  ?token=…&lang=…       a page with a button; mail scanners follow links
 *   POST ?token=…&lang=…       the button
 */

const SITE = "https://www.backpackerportal.com";
const TIMEOUT_MS = 15_000;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function database(
  path: string,
  method: string,
  body: unknown
): Promise<Response> {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

const languageOf = (value: unknown): string =>
  typeof value === "string" && Object.hasOwn(notificationTexts, value)
    ? value
    : "en";

const confirmUrl = (token: string, language: string): string =>
  `/api/newsletter?token=${token}&lang=${language}`;

async function sendConfirmation(
  email: string,
  language: string
): Promise<boolean> {
  const claim = await database("rpc/claim_newsletter_confirmation", "POST", {
    p_email: email,
  });
  if (!claim.ok) {
    return false;
  }
  const token = (await claim.json()) as string | null;
  if (!token) {
    // Unknown, confirmed or asked today. The caller is not told which.
    return true;
  }
  const texts = notificationTexts[language];
  const sent = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: process.env.BREVO_SENDER_NAME ?? "BackpackerPortal",
        email: process.env.BREVO_SENDER_EMAIL ?? "noreply@backpackerportal.com",
      },
      to: [{ email }],
      subject: texts.confirm_title,
      htmlContent: `<div lang="${language}" style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;color:#111">
<p style="font-size:18px;line-height:1.5">${escapeHtml(texts.confirm_text)}</p>
<p style="margin:24px 0"><a href="${SITE}${escapeHtml(confirmUrl(token, language))}" style="background:#1e3a8a;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(texts.confirm_action)}</a></p></div>`,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch(() => null);
  if (!sent?.ok) {
    // Let the next attempt try again today.
    await database(
      `newsletter_subscribers?unsubscribe_token=eq.${token}`,
      "PATCH",
      { confirm_sent_at: null }
    );
    return false;
  }
  return true;
}

async function answerLink(
  method: string,
  token: string,
  language: string
): Promise<Response> {
  const texts = notificationTexts[language];
  if (!UUID_RE.test(token)) {
    return page("Invalid link", "This link is not valid.", 400);
  }
  if (method !== "POST") {
    return page(
      texts.confirm_title,
      texts.confirm_text,
      200,
      `<form method="post" action="${escapeHtml(confirmUrl(token, language))}"><button type="submit">${escapeHtml(texts.confirm_action)}</button></form>`,
      language
    );
  }
  const response = await database(
    `newsletter_subscribers?unsubscribe_token=eq.${token}&unsubscribed_at=is.null`,
    "PATCH",
    { confirmed_at: new Date().toISOString() }
  );
  if (!response.ok) {
    return page("Something went wrong", "Please try again later.", 502);
  }
  return ((await response.json()) as unknown[]).length > 0
    ? page("✓", texts.confirm_done, 200, "", language)
    : page("Link not found", "This link is no longer valid.", 404);
}

const reply = (body: unknown, status: number): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export default async function handler(req: Request): Promise<Response> {
  if (!["GET", "HEAD", "POST"].includes(req.method)) {
    return reply({ error: "Method not allowed" }, 405);
  }
  if (!(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.BREVO_API_KEY)) {
    return reply({ error: "Not configured" }, 503);
  }
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");
  try {
    if (token || req.method !== "POST") {
      return await answerLink(
        req.method,
        token ?? "",
        languageOf(searchParams.get("lang"))
      );
    }
    cleanupStore();
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?";
    if (!checkRateLimit(ip, "contact").allowed) {
      return reply({ error: "Too many requests" }, 429);
    }
    const body = (await req.json().catch(() => null)) as {
      email?: unknown;
      language?: unknown;
    } | null;
    if (typeof body?.email !== "string") {
      return reply({ error: "An email is required" }, 400);
    }
    const ok = await sendConfirmation(
      body.email.trim().toLowerCase(),
      languageOf(body.language)
    );
    return reply({ ok }, ok ? 200 : 502);
  } catch (error) {
    console.error("Newsletter confirmation failed:", error);
    return reply({ error: "Something went wrong" }, 500);
  }
}
