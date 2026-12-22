export const config = {
  runtime: "edge",
};

const SITE = "https://www.backpackerportal.com";
const MAX_JOBS = 10;
const MAX_RECIPIENTS = 300;
const CHUNK = 20;

type JobRow = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
};
type SubRow = { email: string; unsubscribe_token: string };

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
  htmlContent: string
): Promise<boolean> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender,
      to: [{ email: toEmail }],
      subject,
      htmlContent,
    }),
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

async function fetchJson<T>(url: string, key: string): Promise<T> {
  const res = await fetch(url, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  return (await res.json()) as T;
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
  const jobs = await fetchJson<JobRow[]>(
    `${supabaseUrl}/rest/v1/jobs?select=id,title,company,location&order=created_at.desc&created_at=gte.${since}&limit=${MAX_JOBS}`,
    serviceRoleKey
  );
  if (!jobs?.length) {
    return new Response(JSON.stringify({ sent: 0, reason: "no new jobs" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const subs = await fetchJson<SubRow[]>(
    `${supabaseUrl}/rest/v1/newsletter_subscribers?select=email,unsubscribe_token&unsubscribed_at=is.null&limit=${MAX_RECIPIENTS}`,
    serviceRoleKey
  );
  if (!subs?.length) {
    return new Response(JSON.stringify({ sent: 0, reason: "no subscribers" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const subject = `🎒 ${jobs.length} new travel job${jobs.length === 1 ? "" : "s"} this week`;
  let sent = 0;
  for (let i = 0; i < subs.length; i += CHUNK) {
    const batch = subs.slice(i, i + CHUNK);
    const results = await Promise.all(
      batch.map((s) =>
        sendBrevoEmail(
          brevoApiKey,
          sender,
          s.email,
          subject,
          digestHtml(jobs, s.unsubscribe_token)
        ).catch(() => false)
      )
    );
    sent += results.filter(Boolean).length;
  }

  return new Response(
    JSON.stringify({ sent, jobs: jobs.length, subscribers: subs.length }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}
