export const config = {
  runtime: "edge",
};

import { checkRateLimit, cleanupStore } from "./_rate-limit.js";

/**
 * Transactional email. The request only names a database row; the caller must
 * be signed in and own that row, and every word of the message comes from the
 * database, HTML-escaped. Callers cannot choose recipients, subjects or bodies.
 *
 *   Authorization: Bearer <Supabase access token>
 *   { "type": "job_application", "applicationId": "<uuid>" }
 *   { "type": "contact", "submissionId": "<uuid>" }
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BEARER_RE = /^Bearer\s+(\S+)$/i;
const LINE_BREAKS = /[\r\n]+/g;
const NEWLINE = /\r\n|\r|\n/g;
const TIMEOUT_MS = 20_000;
const MAX_LINE = 200;
const MAX_BODY = 5000;

type AuthUser = { id: string; email?: string };

type Env = {
  supabaseUrl: string;
  serviceRoleKey: string;
  adminEmail: string;
};

type Mail = { to: string; subject: string; html: string };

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

async function verifyUser(req: Request, env: Env): Promise<AuthUser> {
  const token = req.headers.get("authorization")?.match(BEARER_RE)?.[1];
  if (!token) {
    throw new RequestError(401, "Authentication required");
  }
  const res = await fetch(`${env.supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new RequestError(401, "Authentication required");
  }
  const user = (await res.json()) as AuthUser;
  if (!(user.id && UUID_RE.test(user.id))) {
    throw new RequestError(401, "Authentication required");
  }
  return user;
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

function requireUuid(value: unknown): string {
  if (typeof value !== "string" || !UUID_RE.test(value)) {
    throw new RequestError(400, "A valid id is required");
  }
  return value;
}

async function jobApplicationMail(
  env: Env,
  user: AuthUser,
  applicationId: string
): Promise<Mail> {
  const application = await loadRow<{
    job_id: string;
    applicant_id: string;
    cover_letter: string | null;
  }>(env, "applications", applicationId, "job_id,applicant_id,cover_letter");
  if (application.applicant_id !== user.id) {
    throw new RequestError(403, "Not your application");
  }
  const job = await loadRow<{
    id: string;
    title: string;
    company: string | null;
    author_id: string;
  }>(
    env,
    "jobs",
    requireUuid(application.job_id),
    "id,title,company,author_id"
  );
  const [author, applicant] = await Promise.all([
    loadRow<{ email: string | null }>(
      env,
      "users",
      requireUuid(job.author_id),
      "email"
    ),
    loadRow<{ name: string | null }>(env, "users", user.id, "name"),
  ]);

  const position = job.company
    ? `${line(job.title)} at ${line(job.company)}`
    : line(job.title);
  const cover = application.cover_letter
    ? `<h3>Cover Letter</h3><p>${paragraph(application.cover_letter)}</p>`
    : "";
  return {
    to: author.email || env.adminEmail,
    subject: subjectLine(`New application for "${job.title}"`),
    html: `
      <h2>New Job Application</h2>
      <p>Someone applied to your job posting on BackpackerPortal.</p>
      <p><strong>Position:</strong> ${position}</p>
      <p><strong>Applicant:</strong> ${line(applicant.name || user.email)} &lt;${line(user.email)}&gt;</p>
      ${cover}
      <hr />
      <p>Log in to BackpackerPortal to review and respond to this application.</p>
      <p style="color:#888;font-size:12px">BackpackerPortal — job ID: ${line(job.id)}</p>
    `,
  };
}

async function contactMail(
  env: Env,
  user: AuthUser,
  submissionId: string
): Promise<Mail> {
  const submission = await loadRow<{
    name: string;
    email: string;
    subject: string;
    message: string;
    user_id: string | null;
  }>(
    env,
    "contact_submissions",
    submissionId,
    "name,email,subject,message,user_id"
  );
  if (submission.user_id !== user.id) {
    throw new RequestError(403, "Not your submission");
  }
  return {
    to: env.adminEmail,
    subject: subjectLine(`[Contact] ${submission.subject}`),
    html: `
      <h2>New Contact Form Submission</h2>
      <p><strong>From:</strong> ${line(submission.name)} &lt;${line(submission.email)}&gt;</p>
      <p><strong>Subject:</strong> ${line(submission.subject)}</p>
      <hr />
      <p>${paragraph(submission.message)}</p>
      <hr />
      <p style="color:#888;font-size:12px">Sent via BackpackerPortal contact form</p>
    `,
  };
}

type Payload = {
  type?: unknown;
  applicationId?: unknown;
  submissionId?: unknown;
};

function buildMail(env: Env, user: AuthUser, payload: Payload): Promise<Mail> {
  if (payload.type === "job_application") {
    return jobApplicationMail(env, user, requireUuid(payload.applicationId));
  }
  if (payload.type === "contact") {
    return contactMail(env, user, requireUuid(payload.submissionId));
  }
  throw new RequestError(400, "Unknown email type");
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const brevoApiKey = process.env.BREVO_API_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!(brevoApiKey && adminEmail && supabaseUrl && serviceRoleKey)) {
    return json({ error: "Email service not configured" }, 503);
  }
  const env: Env = { supabaseUrl, serviceRoleKey, adminEmail };

  try {
    const user = await verifyUser(req, env);

    const payload = (await req.json().catch(() => null)) as Payload | null;
    if (!payload) {
      return json({ error: "Invalid JSON" }, 400);
    }

    cleanupStore();
    const type =
      payload.type === "contact" || payload.type === "job_application"
        ? payload.type
        : "default";
    const { allowed, retryAfter } = checkRateLimit(user.id, type);
    if (!allowed) {
      return json(
        { error: "Too many requests. Please try again later." },
        429,
        { "Retry-After": String(retryAfter) }
      );
    }

    const mail = await buildMail(env, user, payload);
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": brevoApiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: {
          name: process.env.BREVO_SENDER_NAME ?? "BackpackerPortal",
          email:
            process.env.BREVO_SENDER_EMAIL ?? "noreply@backpackerportal.com",
        },
        to: [{ email: mail.to }],
        subject: mail.subject,
        htmlContent: mail.html,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`Brevo error ${res.status}`);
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
