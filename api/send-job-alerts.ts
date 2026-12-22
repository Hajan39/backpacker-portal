export const config = {
  runtime: "edge",
};

const SITE = "https://www.backpackerportal.com";
const MAX_JOBS = 10;
const PAGE_SIZE = 100;
const CHUNK = 20;
// Weekly send: anyone mailed more recently than this is skipped.
const RESEND_GUARD_MS = 6 * 86_400_000;
const TIMEOUT_MS = 20_000;

type JobRow = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
};
type SubRow = { id: string; email: string; unsubscribe_token: string };

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function sendBrevoEmail(
  apiKey: string,
  sender: { name: string; email: string },
  toEmail: string,
  subject: string,
  htmlContent: string,
  unsubscribeToken: string
): Promise<boolean> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender,
      to: [{ email: toEmail }],
      subject,
      htmlContent,
      headers: {
        "List-Unsubscribe": `<${SITE}/api/unsubscribe?token=${unsubscribeToken}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return res.ok;
}

function jobsHtml(jobs: JobRow[]): string {
  return jobs
    .map((j) => {
      const sub = [j.company, j.location]
        .filter((v): v is string => Boolean(v))
        .map(esc)
        .join(" · ");
      return `<tr><td style="padding:12px 0;border-bottom:1px solid #eee">
<a href="${SITE}/marketplace/jobs/${j.id}?utm_source=email&utm_medium=job_alert&utm_campaign=weekly"
style="color:#0e7490;font-weight:600;text-decoration:none;font-size:16px">${esc(j.title)}</a>
${sub ? `<div style="color:#666;font-size:13px;margin-top:2px">${sub}</div>` : ""}</td></tr>`;
    })
    .join("");
}

function digestHtml(jobs: JobRow[], token: string): string {
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;color:#111">
<h2 style="font-size:20px">🎒 New travel jobs this week</h2>
<p style="color:#555">Fresh seasonal &amp; remote roles for travelers.</p>
<table style="width:100%;border-collapse:collapse">${jobsHtml(jobs)}</table>
<p style="margin-top:24px"><a href="${SITE}/marketplace/jobs?utm_source=email&utm_medium=job_alert&utm_campaign=weekly"
style="background:#0e7490;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">See all jobs</a></p>
<hr style="border:none;border-top:1px solid #eee;margin:28px 0">
<p style="color:#999;font-size:12px">You get this because you subscribed to Backpacker Portal job alerts.
<a href="${SITE}/api/unsubscribe?token=${token}" style="color:#999">Unsubscribe</a>.</p></div>`;
}

async function supabaseRequest(
  url: string,
  key: string,
  init: RequestInit & { headers?: Record<string, string> } = {}
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      ...init.headers,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Supabase HTTP ${res.status}`);
  }
  return res;
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

type Sender = { name: string; email: string };

async function sendDigests(
  env: {
    supabaseUrl: string;
    serviceRoleKey: string;
    brevoApiKey: string;
    sender: Sender;
  },
  jobs: JobRow[],
  subject: string
) {
  const table = `${env.supabaseUrl}/rest/v1/newsletter_subscribers`;
  const cutoff = new Date(Date.now() - RESEND_GUARD_MS).toISOString();
  const counts = { subscribers: 0, sent: 0, failed: 0, unrecorded: 0 };

  const sendOne = async (s: SubRow) => {
    const ok = await sendBrevoEmail(
      env.brevoApiKey,
      env.sender,
      s.email,
      subject,
      digestHtml(jobs, s.unsubscribe_token),
      s.unsubscribe_token
    ).catch(() => false);
    if (!ok) {
      counts.failed += 1;
      return;
    }
    counts.sent += 1;
    try {
      await supabaseRequest(
        `${table}?id=eq.${encodeURIComponent(s.id)}`,
        env.serviceRoleKey,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            last_alert_sent_at: new Date().toISOString(),
          }),
        }
      );
    } catch (error) {
      counts.unrecorded += 1;
      console.error(`Could not record alert for subscriber ${s.id}:`, error);
    }
  };

  // Keyset paging: stable even though rows drop out of the filter once sent.
  let lastId = "";
  for (;;) {
    const after = lastId ? `&id=gt.${encodeURIComponent(lastId)}` : "";
    const res = await supabaseRequest(
      `${table}?select=id,email,unsubscribe_token&unsubscribed_at=is.null&or=(last_alert_sent_at.is.null,last_alert_sent_at.lt.${cutoff})&order=id.asc&limit=${PAGE_SIZE}${after}`,
      env.serviceRoleKey
    );
    const page = (await res.json()) as SubRow[];
    counts.subscribers += page.length;
    for (let i = 0; i < page.length; i += CHUNK) {
      await Promise.all(page.slice(i, i + CHUNK).map(sendOne));
    }
    if (page.length < PAGE_SIZE) {
      return counts;
    }
    lastId = page.at(-1)?.id ?? "";
  }
}

export default async function handler(req: Request): Promise<Response> {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  // Fail closed: only run when CRON_SECRET is configured and matches (Vercel
  // cron sends `Authorization: Bearer $CRON_SECRET`).
  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const brevoApiKey = process.env.BREVO_API_KEY;
  const sender = {
    name: process.env.BREVO_SENDER_NAME ?? "BackpackerPortal",
    email: process.env.BREVO_SENDER_EMAIL ?? "noreply@backpackerportal.com",
  };
  if (!(supabaseUrl && serviceRoleKey && brevoApiKey)) {
    return new Response(JSON.stringify({ error: "Not configured" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  try {
    const jobsResponse = await supabaseRequest(
      `${supabaseUrl}/rest/v1/jobs?select=id,title,company,location&order=created_at.desc&created_at=gte.${since}&limit=${MAX_JOBS}`,
      serviceRoleKey,
      { headers: { Prefer: "count=exact" } }
    );
    const jobs = (await jobsResponse.json()) as JobRow[];
    if (jobs.length === 0) {
      return json({ sent: 0, reason: "no new jobs" }, 200);
    }
    // "0-9/137": the total ignores the limit on the listed jobs.
    const total =
      Number(jobsResponse.headers.get("content-range")?.split("/")[1]) ||
      jobs.length;
    const subject = `🎒 ${total} new travel job${total === 1 ? "" : "s"} this week`;

    const counts = await sendDigests(
      { supabaseUrl, serviceRoleKey, brevoApiKey, sender },
      jobs,
      subject
    );
    console.log("Job alert run:", JSON.stringify({ jobs: total, ...counts }));
    return json({ jobs: total, ...counts }, counts.unrecorded ? 500 : 200);
  } catch (error) {
    console.error("Job alert run failed:", error);
    return json({ error: "Job alert run failed" }, 500);
  }
}
