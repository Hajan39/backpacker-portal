import { forApps } from "./_cors.js";
import { fromScheduler } from "./_cron.js";
import { escapeHtml } from "./_jobs.js";
import { type Mail, mailService, sendMails } from "./_mail.js";
import { mailDocument, mailLink } from "./_mail-design.js";
import { fill, mailTexts } from "./_mail-texts.js";
import { type MatchPreview, matchBody } from "./_match-preview.js";
import type { Texts } from "./_notification-texts.js";
import { sendPush, type Vapid } from "./_push.js";
import {
  readServiceAccount,
  type ServiceAccount,
  sendAppPush,
} from "./_push-app.js";
import { checkRateLimit, cleanupStore } from "./_rate-limit.js";

export const config = {
  runtime: "edge",
};

/**
 * Delivers waiting member notifications by e-mail and push.
 *
 * The database creates them (see supabase/migrations), decides who gets what
 * and hands each one out once. The caller chooses nothing and learns nothing: a
 * signed-in member's browser only says "something is waiting" after an action,
 * mostly for somebody else, and a daily cron tries again what was missed.
 */

const SITE = "https://www.backpackerportal.com";
const BATCH = 50;
const TIMEOUT_MS = 15_000;
// The function has to answer within 25 seconds. No new lot after this.
const LOTS_MS = 10_000;
// Lets somebody who has the conversation open read the message first.
const HEAD_START_MS = 4000;
const BEARER_RE = /^Bearer\s+(\S+)$/i;
const LINE_BREAKS = /[\r\n]+/g;

export type Notification = {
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
  /** Of browsers. */
  endpoints: string[];
  /** Of phones with our app. Missing until the migration has run. */
  app_tokens?: string[];
  /** A part of what a saved search found. Missing for everything else. */
  preview?: MatchPreview | null;
};

type Env = {
  supabaseUrl: string;
  serviceRoleKey: string;
  vapid: Vapid | null;
  apps: ServiceAccount | null;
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
    apps: readServiceAccount(),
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
  return fill(texts[kind], values).replace(LINE_BREAKS, " ");
}

function mailHtml(texts: Texts, text: string, item: Notification): string {
  const stop = mailLink(escapeHtml(texts.stop), unsubscribeUrl(item));
  return mailDocument({
    language: escapeHtml(item.language),
    title: escapeHtml(text),
    body: item.preview
      ? matchBody(item.preview, texts, item.language, item.link)
      : "",
    action: {
      label: escapeHtml(texts.open),
      url: escapeHtml(SITE + item.link),
    },
    footer: `${escapeHtml(texts.reason)} ${stop}`,
  });
}

const unsubscribeUrl = (item: Notification): string =>
  `${SITE}/api/unsubscribe?member=${item.unsubscribe_token}`;

export function notificationMail(
  item: Notification & { email: string },
  texts: Texts
): Mail {
  const text = notificationText(texts, item);
  return {
    to: item.email,
    subject: text.slice(0, 200),
    html: mailHtml(texts, text, item),
    unsubscribeUrl: unsubscribeUrl(item),
  };
}

type PushResult = "sent" | "gone" | "failed";

async function pushAll(env: Env, item: Notification): Promise<number> {
  const { vapid, apps } = env;
  const pushTo = async (address: string, send: Promise<PushResult>) => {
    const result = await send;
    if (result === "gone") {
      await database(
        env,
        `push_subscriptions?endpoint=eq.${encodeURIComponent(address)}`,
        { method: "DELETE" }
      );
    }
    return result;
  };
  const results = await Promise.all([
    ...(vapid
      ? item.endpoints.map((endpoint) =>
          pushTo(endpoint, sendPush(endpoint, vapid))
        )
      : []),
    ...(apps
      ? (item.app_tokens ?? []).map((token) =>
          pushTo(token, sendAppPush(token, apps))
        )
      : []),
  ]);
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

async function deliverLot(env: Env, freshOnly: boolean) {
  const response = await database(env, "rpc/claim_notifications", {
    method: "POST",
    body: { p_limit: BATCH, p_fresh_only: freshOnly },
  });
  const items = (await response.json()) as Notification[];
  const counts = { claimed: items.length, mailed: 0, pushed: 0, failed: 0 };

  // Without an e-mail service members are told in the app and by push only.
  const mailed = mailService()
    ? items.filter((item): item is Notification & { email: string } =>
        Boolean(item.email)
      )
    : [];
  const mailAll = async () => {
    if (mailed.length === 0) {
      return [];
    }
    const textsIn = await mailTexts();
    return sendMails(
      mailed.map((item) => notificationMail(item, textsIn(item.language)))
    );
  };
  const [accepted] = await Promise.all([
    mailAll(),
    ...items.map(async (item) => {
      counts.pushed += await pushAll(env, item).catch(() => 0);
    }),
  ]);
  counts.mailed = accepted.filter(Boolean).length;
  const refused = mailed.filter((_, i) => !accepted[i]);
  counts.failed = refused.length;
  if (refused.length > 0) {
    // Back to the queue; the database stops after three attempts.
    const ids = refused.map((item) => item.id).join(",");
    const giveBack = () =>
      database(env, `member_notifications?id=in.(${ids})`, {
        method: "PATCH",
        body: { delivered_at: null },
      });
    // Unless it works, these would count as delivered.
    await giveBack().catch(giveBack);
  }
  return counts;
}

/**
 * Lot after lot until nothing waits. A refused mail ends it: the service is
 * down or full, and the next lots would only lose an attempt.
 *
 * @param freshOnly leaves what was refused before to the daily run
 */
export async function deliver(env: Env, freshOnly = false) {
  const end = Date.now() + LOTS_MS;
  const total = { claimed: 0, mailed: 0, pushed: 0, failed: 0 };
  let more = true;
  while (more) {
    const lot = await deliverLot(env, freshOnly);
    total.claimed += lot.claimed;
    total.mailed += lot.mailed;
    total.pushed += lot.pushed;
    total.failed += lot.failed;
    more = lot.claimed === BATCH && lot.failed === 0;
    if (more && Date.now() > end) {
      console.warn("Notifications: more are waiting for the next run");
      more = false;
    }
  }
  return total;
}

async function handler(req: Request): Promise<Response> {
  const fromCron = fromScheduler(req);
  if (!fromCron && req.method !== "POST") {
    // Another method is only for the scheduler, and that one signs in.
    return json({ error: "Unauthorized" }, 401);
  }
  const env = readEnv();
  if (!env) {
    return json({ error: "Not configured" }, 503);
  }

  try {
    if (!fromCron) {
      const caller = await callerId(req, env);
      if (!caller) {
        return json({ error: "Unauthorized" }, 401);
      }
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
    const counts = await deliver(env, !fromCron);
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

export default forApps(handler);
