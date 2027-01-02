import { boost } from "./_boost.js";
import { forApps } from "./_cors.js";
import { escapeHtml } from "./_jobs.js";
import { mailService, sendMail } from "./_mail.js";
import { newsletterMail } from "./_mail-letters.js";
import { mailTexts } from "./_mail-texts.js";
import { notificationTexts } from "./_notification-texts.js";
import { outdoors } from "./_outdoors.js";
import { page } from "./_page.js";
import { checkRateLimit, cleanupStore } from "./_rate-limit.js";

export const config = {
  runtime: "edge",
};

/**
 * Confirmation of a newsletter address, so that nobody can sign up others.
 *
 *   POST { email, language }   send the confirmation, at most once a day. The
 *                              answer is the same for every address and comes
 *                              before the work, so neither it nor its time
 *                              tells whether somebody subscribes.
 *   GET  ?token=…&lang=…       a page with a button; mail scanners follow links
 *   POST ?token=…&lang=…       the button
 *
 * It also answers for /api/boost and /api/outdoors, which have nothing to do with
 * it: the hosting plan allows twelve functions and all are taken.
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
): Promise<void> {
  const claim = await database("rpc/claim_newsletter_confirmation", "POST", {
    p_email: email,
  });
  if (!claim.ok) {
    throw new Error(`Database: it returned ${claim.status}`);
  }
  const token = (await claim.json()) as string | null;
  if (!token) {
    // Unknown, confirmed or asked today.
    return;
  }
  const textsIn = await mailTexts();
  const sent = await sendMail(
    newsletterMail(
      email,
      language,
      textsIn(language),
      SITE + confirmUrl(token, language)
    )
  );
  if (!sent) {
    // Let the next attempt try again today.
    await database(
      `newsletter_subscribers?unsubscribe_token=eq.${token}`,
      "PATCH",
      { confirm_sent_at: null }
    );
    throw new Error("The confirmation e-mail was not sent");
  }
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
    { confirmed_at: new Date().toISOString(), language }
  );
  if (!response.ok) {
    return page("Something went wrong", "Please try again later.", 502);
  }
  return ((await response.json()) as unknown[]).length > 0
    ? page("✓", texts.confirm_done, 200, "", language)
    : page("Link not found", "This link is no longer valid.", 404);
}

const reply = (
  body: unknown,
  status: number,
  headers: Record<string, string> = {}
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

type Context = { waitUntil?: (work: Promise<unknown>) => void };

async function handler(req: Request, context?: Context): Promise<Response> {
  const other = new URL(req.url).searchParams.get("do");
  if (other === "boost") {
    return boost(req);
  }
  if (other === "outdoors") {
    return outdoors(req);
  }
  if (!["GET", "HEAD", "POST"].includes(req.method)) {
    return reply({ error: "Method not allowed" }, 405, {
      Allow: "GET, HEAD, POST",
    });
  }
  if (!(process.env.SUPABASE_SERVICE_ROLE_KEY && mailService())) {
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
    const { allowed, retryAfter } = checkRateLimit(ip, "contact");
    if (!allowed) {
      return reply({ error: "Too many requests" }, 429, {
        "Retry-After": String(retryAfter),
      });
    }
    const body = (await req.json().catch(() => null)) as {
      email?: unknown;
      language?: unknown;
    } | null;
    if (typeof body?.email !== "string") {
      return reply({ error: "An email is required" }, 400);
    }
    const work = sendConfirmation(
      body.email.trim().toLowerCase(),
      languageOf(body.language)
    ).catch((error) => console.error("Newsletter confirmation failed:", error));
    if (context?.waitUntil) {
      context.waitUntil(work);
    } else {
      await work;
    }
    return reply({ ok: true }, 200);
  } catch (error) {
    console.error("Newsletter confirmation failed:", error);
    return reply({ error: "Something went wrong" }, 500);
  }
}

export default forApps(handler);
