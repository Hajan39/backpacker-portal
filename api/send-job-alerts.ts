import {
  countryName,
  escapeHtml as esc,
  JOB_COLUMNS,
  type JobQuery,
  type JobRow,
  PERIODS,
  parseJobQuery,
  placeText,
} from "./_jobs.js";
import { type Mail, mailService, sendMails } from "./_mail.js";
import { mailDocument, mailLink, mailParagraph } from "./_mail-design.js";
import { notificationTexts, type Texts } from "./_notification-texts.js";

export const config = {
  runtime: "edge",
};

const SITE = "https://www.backpackerportal.com";
const MAX_JOBS = 10;
const PAGE_SIZE = 100;
// Sent in one request, then recorded.
const CHUNK = 50;
// Weekly send: anyone mailed more recently than this is skipped.
const RESEND_GUARD_MS = 6 * 86_400_000;
const TIMEOUT_MS = 20_000;

// The week's new jobs a digest can choose from.
const JOB_POOL = 1000;

type SubRow = {
  id: string;
  email: string;
  unsubscribe_token: string;
  filters: Record<string, string> | null;
  language: string | null;
  member: { contact: { language: string } | null } | null;
};

const PLACEHOLDER = /\{\{(\w+)\}\}/g;

const contains = (haystack: string, needle: string): boolean =>
  haystack.toLowerCase().includes(needle.toLowerCase());

/** The same rules as the search on the website. */
export function matches(job: JobRow, query: JobQuery): boolean {
  const text = `${job.title} ${job.company ?? ""} ${job.location ?? ""} ${job.description}`;
  return (
    (query.q ?? "")
      .split(" ")
      .filter(Boolean)
      .every((word) => contains(text, word)) &&
    (!query.location || contains(job.location ?? "", query.location)) &&
    (!query.country || job.country === query.country) &&
    (!query.category || job.category === query.category) &&
    (query.perks ?? []).every((p) => (job.perks ?? []).includes(p))
  );
}

/** "lyže a zima · Kanada", or "" for the general digest. */
function describe(query: JobQuery, language: string, texts: Texts): string {
  return [
    query.q,
    query.category && (texts[`category_${query.category}`] ?? query.category),
    ...(query.perks ?? []).map((perk) => texts[`perk_${perk}`] ?? perk),
    query.location,
    countryName(query.country, language),
  ]
    .filter(Boolean)
    .join(" · ");
}

function pay(job: JobRow, language: string, texts: Texts): string {
  if (!(job.salary_amount && job.salary_currency)) {
    return "";
  }
  const amount = new Intl.NumberFormat(language, {
    maximumFractionDigits: 2,
  }).format(job.salary_amount);
  const period = texts[`per_${PERIODS[job.salary_frequency ?? ""]}`];
  return `${amount} ${job.salary_currency}${period ? ` / ${period}` : ""}`;
}

function jobsHtml(jobs: JobRow[], language: string, texts: Texts): string {
  return jobs
    .map((j) => {
      const sub = [
        j.company ?? "",
        placeText(j, language),
        pay(j, language, texts),
      ]
        .filter(Boolean)
        .map(esc)
        .join(" · ");
      return `<tr><td style="padding:14px 0;border-top:1px solid #e6e4df">
<a href="${SITE}/marketplace/jobs/${j.id}?utm_source=email&utm_medium=job_alert&utm_campaign=weekly"
style="color:#115e59;font-weight:600;text-decoration:none;font-size:16px">${esc(j.title)}</a>
${sub ? `<div style="color:#5a605c;font-size:14px;line-height:1.5;margin-top:4px">${sub}</div>` : ""}</td></tr>`;
    })
    .join("");
}

const fill = (text: string, values: Record<string, string>): string =>
  text.replace(PLACEHOLDER, (_, name: string) => values[name] ?? "");

/** The language of the account, else the one the address was confirmed in. */
function languageOf(s: SubRow): string {
  const language = s.member?.contact?.language ?? s.language ?? "";
  return Object.hasOwn(notificationTexts, language) ? language : "en";
}

/** The subscriber's digest, or null when nothing new matches. */
function digest(s: SubRow, jobs: JobRow[]): Mail | null {
  const params = new URLSearchParams(s.filters ?? {});
  const query = parseJobQuery(params);
  const language = languageOf(s);
  const texts = notificationTexts[language];
  const label = describe(query, language, texts);
  const found = label ? jobs.filter((j) => matches(j, query)) : jobs;
  if (found.length === 0) {
    return null;
  }
  const shown = found.slice(0, MAX_JOBS);
  const search = params.size > 0 ? `${esc(params.toString())}&amp;` : "";
  const unsubscribeUrl = `${SITE}/api/unsubscribe?token=${s.unsubscribe_token}`;
  const total = String(found.length);
  return {
    to: s.email,
    subject: label
      ? fill(texts.job_match, { title: label, total })
      : `${texts.digest_title}: ${total}`,
    html: mailDocument({
      language,
      title: esc(texts.digest_title),
      preview: shown.map((job) => esc(job.title)).join(", "),
      body: `${mailParagraph(esc(label ? fill(texts.digest_search, { title: label }) : texts.digest_intro))}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${jobsHtml(shown, language, texts)}</table>`,
      action: {
        label: esc(texts.digest_all),
        url: `${SITE}/marketplace/jobs?${search}utm_source=email&amp;utm_medium=job_alert&amp;utm_campaign=weekly`,
      },
      footer: `${esc(texts.digest_reason)} ${mailLink(esc(texts.stop), unsubscribeUrl)}`,
    }),
    unsubscribeUrl,
  };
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

async function sendDigests(
  env: { supabaseUrl: string; serviceRoleKey: string },
  jobs: JobRow[]
) {
  const table = `${env.supabaseUrl}/rest/v1/newsletter_subscribers`;
  const cutoff = new Date(Date.now() - RESEND_GUARD_MS).toISOString();
  const counts = {
    subscribers: 0,
    sent: 0,
    failed: 0,
    unrecorded: 0,
    nothingNew: 0,
  };

  const record = async (s: SubRow) => {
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

  const sendLot = async (lot: SubRow[]) => {
    const ready = lot.flatMap((s) => {
      const mail = digest(s, jobs);
      return mail ? [{ s, mail }] : [];
    });
    const accepted = await sendMails(ready.map(({ mail }) => mail));
    const sent = ready.filter((_, i) => accepted[i]);
    counts.nothingNew += lot.length - ready.length;
    counts.sent += sent.length;
    counts.failed += ready.length - sent.length;
    await Promise.all(sent.map(({ s }) => record(s)));
  };

  // Keyset paging: stable even though rows drop out of the filter once sent.
  let lastId = "";
  for (;;) {
    const after = lastId ? `&id=gt.${encodeURIComponent(lastId)}` : "";
    const res = await supabaseRequest(
      `${table}?select=id,email,unsubscribe_token,filters,language,member:users(contact:member_contact(language))&unsubscribed_at=is.null&confirmed_at=not.is.null&or=(last_alert_sent_at.is.null,last_alert_sent_at.lt.${cutoff})&order=id.asc&limit=${PAGE_SIZE}${after}`,
      env.serviceRoleKey
    );
    const page = (await res.json()) as SubRow[];
    counts.subscribers += page.length;
    for (let i = 0; i < page.length; i += CHUNK) {
      await sendLot(page.slice(i, i + CHUNK));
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
  if (!(supabaseUrl && serviceRoleKey && mailService())) {
    return new Response(JSON.stringify({ error: "Not configured" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  try {
    const jobsResponse = await supabaseRequest(
      `${supabaseUrl}/rest/v1/jobs?select=${JOB_COLUMNS}&listed=is.true&or=(valid_until.is.null,valid_until.gte.${new Date().toISOString().slice(0, 10)})&order=created_at.desc&created_at=gte.${since}&limit=${JOB_POOL}`,
      serviceRoleKey
    );
    const jobs = (await jobsResponse.json()) as JobRow[];
    if (jobs.length === 0) {
      return json({ sent: 0, reason: "no new jobs" }, 200);
    }

    const counts = await sendDigests({ supabaseUrl, serviceRoleKey }, jobs);
    console.log(
      "Job alert run:",
      JSON.stringify({ jobs: jobs.length, ...counts })
    );
    return json(
      { jobs: jobs.length, ...counts },
      counts.unrecorded ? 500 : 200
    );
  } catch (error) {
    console.error("Job alert run failed:", error);
    return json({ error: "Job alert run failed" }, 500);
  }
}
