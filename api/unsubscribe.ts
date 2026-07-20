export const config = {
  runtime: "edge",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(title: string, message: string, status: number): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#0e3a45;color:#fff;
display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px}
.card{max-width:440px;text-align:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);
border-radius:16px;padding:40px 32px}h1{font-size:22px;margin:0 0 8px}p{color:#b9d7dc;margin:0 0 20px}
a{color:#5eead4;text-decoration:none;font-weight:600}</style></head>
<body><div class="card"><h1>${title}</h1><p>${message}</p>
<a href="https://backpackerportal.com">← Back to Backpacker Portal</a></div></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export default async function handler(req: Request): Promise<Response> {
  const token = new URL(req.url).searchParams.get("token");
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!(token && UUID_RE.test(token))) {
    return page("Invalid link", "This unsubscribe link is not valid.", 400);
  }
  if (!(supabaseUrl && serviceRoleKey)) {
    return page(
      "Temporarily unavailable",
      "Please try again later.",
      503
    );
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
      }
    );
    const rows = (await res.json()) as unknown[];
    if (!res.ok || rows.length === 0) {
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
