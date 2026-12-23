export const config = {
  runtime: "edge",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(
  title: string,
  message: string,
  status: number,
  action = ""
): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
<style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#0e3a45;color:#fff;
display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px}
.card{max-width:440px;text-align:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);
border-radius:16px;padding:40px 32px}h1{font-size:22px;margin:0 0 8px}p{color:#b9d7dc;margin:0 0 20px}
a{color:#5eead4;text-decoration:none;font-weight:600}
button{background:#5eead4;color:#0e3a45;border:0;border-radius:8px;padding:12px 20px;font-size:15px;
font-weight:600;cursor:pointer;margin-bottom:20px}</style></head>
<body><div class="card"><h1>${title}</h1><p>${message}</p>${action}
<div><a href="https://www.backpackerportal.com">← Back to Backpacker Portal</a></div></div></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

/** The opt-out link in notification e-mails (offers, messages, …). */
async function memberEmails(method: string, token: string): Promise<Response> {
  if (!UUID_RE.test(token)) {
    return page("Invalid link", "This unsubscribe link is not valid.", 400);
  }
  if (method !== "POST") {
    return page(
      "Stop notification emails?",
      "You will no longer get an email when someone makes you an offer or writes to you. You will still see it on the website.",
      200,
      `<form method="post" action="/api/unsubscribe?member=${token}"><button type="submit">Stop emails</button></form>`
    );
  }
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!(supabaseUrl && serviceRoleKey)) {
    return page("Temporarily unavailable", "Please try again later.", 503);
  }
  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/rpc/stop_notification_emails`,
      {
        method: "POST",
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_token: token }),
        signal: AbortSignal.timeout(20_000),
      }
    );
    if (!res.ok) {
      return page("Something went wrong", "Please try again later.", 502);
    }
    return (await res.json()) === true
      ? page(
          "Emails are off",
          "You can turn them on again in your settings.",
          200
        )
      : page("Link not found", "This link is no longer valid.", 404);
  } catch {
    return page("Something went wrong", "Please try again later.", 500);
  }
}

/**
 * GET only shows a confirmation form: mail scanners follow links, so it must
 * not change anything. POST — the form, or a mail client's one-click request
 * announced by `List-Unsubscribe-Post` — unsubscribes.
 */
export default async function handler(req: Request): Promise<Response> {
  if (!["GET", "HEAD", "POST"].includes(req.method)) {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD, POST" },
    });
  }

  const { searchParams } = new URL(req.url);
  const member = searchParams.get("member");
  if (member) {
    return memberEmails(req.method, member);
  }

  const token = searchParams.get("token");
  if (!(token && UUID_RE.test(token))) {
    return page("Invalid link", "This unsubscribe link is not valid.", 400);
  }

  if (req.method !== "POST") {
    return page(
      "Unsubscribe from job alerts?",
      "You will stop receiving the weekly job-alert emails.",
      200,
      `<form method="post" action="/api/unsubscribe?token=${token}"><button type="submit">Unsubscribe</button></form>`
    );
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!(supabaseUrl && serviceRoleKey)) {
    return page("Temporarily unavailable", "Please try again later.", 503);
  }

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/newsletter_subscribers?unsubscribe_token=eq.${encodeURIComponent(
        token
      )}`,
      {
        method: "PATCH",
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({ unsubscribed_at: new Date().toISOString() }),
        signal: AbortSignal.timeout(20_000),
      }
    );
    if (!res.ok) {
      return page("Something went wrong", "Please try again later.", 502);
    }
    const rows = (await res.json()) as unknown[];
    if (rows.length === 0) {
      return page(
        "Link not found",
        "We couldn't find this subscription — it may already be removed.",
        404
      );
    }
    return page(
      "You're unsubscribed",
      "You won't receive any more job-alert emails. You can resubscribe anytime.",
      200
    );
  } catch {
    return page("Something went wrong", "Please try again later.", 500);
  }
}
