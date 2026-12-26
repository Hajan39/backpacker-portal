import { escapeHtml } from "./_jobs.js";
import { type Mail, mailService, sendMails } from "./_mail.js";
import { notificationTexts, type Texts } from "./_notification-texts.js";
import { sendPush, type Vapid } from "./_push.js";
import { checkRateLimit, cleanupStore } from "./_rate-limit.js";

export const config = {
  runtime: "edge",
};

/**
 * Delivers waiting member notifications by e-mail and push.
 *
 * The database creates them (see supabase/migrations), decides who gets what
 * and hands each one out once. The caller chooses nothing: a signed-in
 * member's browser only says "something is waiting" after an action, and a
 * daily cron picks up whatever was missed.
 */

const SITE = "https://www.backpackerportal.com";
const BATCH = 50;
const TIMEOUT_MS = 15_000;
// Lets somebody who has the conversation open read the message first.
const HEAD_START_MS = 4000;
const BEARER_RE = /^Bearer\s+(\S+)$/i;
const LINE_BREAKS = /[\r\n]+/g;
const PLACEHOLDER = /\{\{(\w+)\}\}/g;

type Notification = {
  id: string;
  kind: string;
  params: {
    title?: string;
    price?: number;
    currency?: string;
    total?: number;
    reason?: string;
    days?: number;
  };
  link: string;
  /** Null when the member switched e-mails off. */
  email: string | null;
  language: string;
  unsubscribe_token: string;
  endpoints: string[];
};

type Env = {
  supabaseUrl: string;
  serviceRoleKey: string;
  vapid: Vapid | null;
};

function readEnv(): Env | null {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!(supabaseUrl && serviceRoleKey)) {
    return null;
  }
  const publicKey = process.env.VITE_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  return {
    supabaseUrl,
    serviceRoleKey,
    vapid:
      publicKey && privateKey ? { publicKey, privateKey, subject: SITE } : null,
  };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function database(
  env: Env,
  path: string,
  init: { method: string; body?: unknown }
): Promise<Response> {
  const response = await fetch(`${env.supabaseUrl}/rest/v1/${path}`, {
    method: init.method,
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${env.serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Supabase HTTP ${response.status} for ${path}`);
  }
  return response;
}

/** Id of the signed-in caller, or null. */
async function callerId(req: Request, env: Env): Promise<string | null> {
  const token = req.headers.get("authorization")?.match(BEARER_RE)?.[1];
  if (!token) {
    return null;
  }
  const response = await fetch(`${env.supabaseUrl}/auth/v1/user`, {
    headers: { apikey: env.serviceRoleKey, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return response.ok ? ((await response.json()) as { id: string }).id : null;
}

export function notificationText(
  texts: Texts,
  { kind, params, language }: Notification
): string {
  const price =
    params.price === undefined
      ? ""
      : `${params.price.toLocaleString(language)} ${params.currency ?? ""}`.trim();
  const values: Record<string, string> = {
    title: params.title ?? "",
    price,
    total: String(params.total ?? ""),
    reason: params.reason ?? "",
    days: String(params.days ?? ""),
  };
  return texts[kind]
    .replace(PLACEHOLDER, (_, name: string) => values[name] ?? "")
    .replace(LINE_BREAKS, " ");
}

function mailHtml(texts: Texts, text: string, item: Notification): string {
  return `<div lang="${escapeHtml(item.language)}" style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;color:#111">
<p style="font-size:18px;line-height:1.5">${escapeHtml(text)}</p>
<p style="margin:24px 0"><a href="${escapeHtml(SITE + item.link)}" style="background:#0f766e;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(texts.open)}</a></p>
<hr style="border:none;border-top:1px solid #eee;margin:28px 0">
<p style="color:#6b6b6b;font-size:12px">${item.kind === "job_expiring" ? "" : escapeHtml(texts.reason)} <a href="${unsubscribeUrl(item)}" style="color:#6b6b6b">${escapeHtml(texts.stop)}</a></p></div>`;
}

const unsubscribeUrl = (item: Notification): string =>
  `${SITE}/api/unsubscribe?member=${item.unsubscribe_token}`;

function toMail(item: Notification & { email: string }): Mail {
  const texts = notificationTexts[item.language] ?? notificationTexts.en;
  const text = notificationText(texts, item);
  return {
    to: item.email,
    subject: text.slice(0, 200),
    html: mailHtml(texts, text, item),
    unsubscribeUrl: unsubscribeUrl(item),
  };
}

async function pushAll(env: Env, item: Notification): Promise<number> {
  const { vapid } = env;
  if (!vapid) {
    return 0;
  }
  const results = await Promise.all(
    item.endpoints.map(async (endpoint) => {
      const result = await sendPush(endpoint, vapid);
      if (result === "gone") {
        await database(
          env,
          `push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`,
          { method: "DELETE" }
        );
      }
      return result;
    })
  );
  return results.filter((result) => result === "sent").length;
}

/** Looks for new jobs that fit saved searches; how many members it told. */
async function reportJobs(env: Env): Promise<number> {
  const response = await database(env, "rpc/report_jobs_to_watches", {
    method: "POST",
    body: {},
  });
  return (await response.json()) as number;
}

export async function deliver(env: Env, userId: string | null = null) {
  const response = await database(env, "rpc/claim_notifications", {
    method: "POST",
    // Browser requests may only claim the caller's own notifications.
    // The scheduled cron passes null and can drain the entire queue.
    body: { p_limit: BATCH, p_user_id: userId },
  });
  const items = (await response.json()) as Notification[];
  const counts = { claimed: items.length, mailed: 0, pushed: 0, failed: 0 };

  // Without an e-mail service members are told in the app and by push only.
  const mailed = mailService()
    ? items.filter((item): item is Notification & { email: string } =>
        Boolean(item.email)
      )
    : [];
  const [accepted] = await Promise.all([
    sendMails(mailed.map(toMail)),
    ...items.map(async (item) => {
      counts.pushed += await pushAll(env, item).catch(() => 0);
    }),
  ]);
  counts.mailed = accepted.filter(Boolean).length;
  const refused = mailed.filter((_, i) => !accepted[i]);
  counts.failed = refused.length;
  // Back to the queue; the database stops after three attempts.
  await Promise.all(
    refused.map((item) =>
      database(env, `member_notifications?id=eq.${item.id}`, {
        method: "PATCH",
        body: { delivered_at: null },
      })
    )
  );
  return counts;
}

export default async function handler(req: Request): Promise<Response> {
  const cronSecret = process.env.CRON_SECRET;
  const fromCron =
    Boolean(cronSecret) &&
    req.headers.get("authorization") === `Bearer ${cronSecret}`;
  if (!fromCron && req.method !== "POST") {
    return json({ error: "Unauthorized" }, 401);
  }
  const env = readEnv();
  if (!env) {
    return json({ error: "Not configured" }, 503);
  }

  try {
    let notificationUserId: string | null = null;
    if (!fromCron) {
      const caller = await callerId(req, env);
      if (!caller) {
        return json({ error: "Unauthorized" }, 401);
      }
      notificationUserId = caller;
      cleanupStore();
      const { allowed, retryAfter } = checkRateLimit(caller, "notify");
      if (!allowed) {
        return new Response(JSON.stringify({ error: "Too many requests" }), {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(retryAfter),
          },
        });
      }
      await new Promise((resolve) => setTimeout(resolve, HEAD_START_MS));
    }
    let jobAlerts: number | null = null;
    if (fromCron) {
      // Before the delivery, so that it goes out in the same run. Everything
      // else is delivered even when it fails; the next day makes up for it.
      jobAlerts = await reportJobs(env).catch((error) => {
        console.error("Job searches failed:", error);
        return null;
      });
    }
    const counts = await deliver(env, notificationUserId);
    if (counts.claimed > 0) {
      console.log("Notifications:", JSON.stringify(counts));
    }
    // Members learn nothing about other people's notifications.
    return fromCron
      ? json({ ...counts, jobAlerts })
      : new Response(null, { status: 204 });
  } catch (error) {
    console.error("Notification run failed:", error);
    return json({ error: "Notification run failed" }, 500);
  }
}
