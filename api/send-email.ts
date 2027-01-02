export const config = {
  runtime: "edge",
};

import { forApps } from "./_cors.js";
import { type Mail, mailService, sendMail } from "./_mail.js";
import { mailAdmin } from "./_mail-admin.js";
import { mailDocument, mailParagraph } from "./_mail-design.js";
import { signedIn } from "./_member.js";
import { checkRateLimit, cleanupStore } from "./_rate-limit.js";
import { signInMail } from "./_sign-in-mail.js";

/**
 * Contact form email. Everything members do to each other goes through
 * notify.ts instead. The request only names a database row. A member must own
 * it; a guest can only name one written by a guest. Every word of the message comes from the
 * database, HTML-escaped. Callers cannot choose recipients, subjects or bodies.
 *
 *   Authorization: Bearer <Supabase access token>   (members)
 *   { "type": "contact", "submissionId": "<uuid>" }
 *
 * It also answers for the e-mails of the administration (?do=texts) and those of
 * Supabase (?do=sign-in), because the hosting plan allows no more functions.
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LINE_BREAKS = /[\r\n]+/g;
const NEWLINE = /\r\n|\r|\n/g;
const TIMEOUT_MS = 20_000;
const FRESH_MS = 10 * 60_000;
const MAX_LINE = 200;
const MAX_BODY = 5000;

type Env = {
  supabaseUrl: string;
  serviceRoleKey: string;
  adminEmail: string;
};

class RequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const line = (value: string | null | undefined): string =>
  escapeHtml((value ?? "").slice(0, MAX_LINE));

const paragraph = (value: string): string =>
  escapeHtml(value.slice(0, MAX_BODY)).replace(NEWLINE, "<br>");

const subjectLine = (value: string): string =>
  value.replace(LINE_BREAKS, " ").slice(0, MAX_LINE);

function json(
  body: unknown,
  status: number,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

/** Id of the signed-in caller, or null for a guest. A blocked one may write. */
async function callerId(req: Request): Promise<string | null> {
  if (!req.headers.has("authorization")) {
    return null;
  }
  const caller = await signedIn(req);
  if (!caller) {
    throw new RequestError(401, "Authentication required");
  }
  return caller.id;
}

/** Read one row by id with the service key. */
async function loadRow<T>(
  env: Env,
  table: string,
  id: string,
  select: string
): Promise<T> {
  const res = await fetch(
    `${env.supabaseUrl}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}&select=${select}`,
    {
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase HTTP ${res.status} reading ${table}`);
  }
  const [row] = (await res.json()) as T[];
  if (!row) {
    throw new RequestError(404, "Not found");
  }
  return row;
}

/**
 * True for the first request that asks for a message, false for every later one.
 * A new row has the same time in both columns and the database moves `updated_at`
 * on every update, so only one update can find it unchanged. When the e-mail then
 * fails, the message still waits in /admin/messages.
 */
async function claimSubmission(
  env: Env,
  id: string,
  createdAt: string
): Promise<boolean> {
  const query = new URLSearchParams({
    id: `eq.${id}`,
    updated_at: `eq.${createdAt}`,
    select: "id",
  });
  const res = await fetch(
    `${env.supabaseUrl}/rest/v1/contact_submissions?${query}`,
    {
      method: "PATCH",
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ updated_at: new Date().toISOString() }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase HTTP ${res.status} claiming a message`);
  }
  return ((await res.json()) as unknown[]).length > 0;
}

function requireUuid(value: unknown): string {
  if (typeof value !== "string" || !UUID_RE.test(value)) {
    throw new RequestError(400, "A valid id is required");
  }
  return value;
}

async function contactMail(
  env: Env,
  caller: string | null,
  submissionId: string
): Promise<Mail> {
  const submission = await loadRow<{
    name: string;
    email: string;
    subject: string;
    message: string;
    user_id: string | null;
    created_at: string;
  }>(
    env,
    "contact_submissions",
    submissionId,
    "name,email,subject,message,user_id,created_at"
  );
  if (submission.user_id !== caller) {
    throw new RequestError(403, "Not your submission");
  }
  // The form asks right after saving. Later it would only fill our mailbox.
  if (
    Date.now() - Date.parse(submission.created_at) > FRESH_MS ||
    !(await claimSubmission(env, submissionId, submission.created_at))
  ) {
    throw new RequestError(409, "Already received");
  }
  return {
    to: env.adminEmail,
    subject: subjectLine(`[Contact] ${submission.subject}`),
    html: mailDocument({
      language: "en",
      title: line(submission.subject),
      body: `${mailParagraph(`<strong>${line(submission.name)}</strong><br>${line(submission.email)}`)}${mailParagraph(paragraph(submission.message))}`,
      footer: "Sent with the contact form.",
    }),
  };
}

type Payload = {
  type?: unknown;
  submissionId?: unknown;
};

function buildMail(
  env: Env,
  caller: string | null,
  payload: Payload
): Promise<Mail> {
  if (payload.type === "contact") {
    return contactMail(env, caller, requireUuid(payload.submissionId));
  }
  throw new RequestError(400, "Unknown email type");
}

async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405, { Allow: "POST" });
  }

  const other = new URL(req.url).searchParams.get("do");
  if (other === "texts") {
    return mailAdmin(req);
  }
  if (other === "sign-in") {
    return signInMail(req);
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!(mailService() && adminEmail && supabaseUrl && serviceRoleKey)) {
    return json({ error: "Email service not configured" }, 503);
  }
  const env: Env = { supabaseUrl, serviceRoleKey, adminEmail };

  try {
    const caller = await callerId(req);

    const payload = (await req.json().catch(() => null)) as Payload | null;
    if (!payload) {
      return json({ error: "Invalid JSON" }, 400);
    }

    cleanupStore();
    const { allowed, retryAfter } = checkRateLimit(
      caller ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?",
      "contact"
    );
    if (!allowed) {
      return json(
        { error: "Too many requests. Please try again later." },
        429,
        { "Retry-After": String(retryAfter) }
      );
    }

    const mail = await buildMail(env, caller, payload);
    if (!(await sendMail(mail))) {
      return json({ ok: false, error: "Failed to send email" }, 500);
    }
    return json({ ok: true }, 200);
  } catch (error) {
    if (error instanceof RequestError) {
      return json({ error: error.message }, error.status);
    }
    console.error("Email send error:", error);
    return json({ ok: false, error: "Failed to send email" }, 500);
  }
}

export default forApps(handler);
