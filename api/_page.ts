import { escapeHtml } from "./_jobs.js";

/** A small stand-alone page for links in e-mails. `action` is trusted HTML. */
export function page(
  title: string,
  message: string,
  status: number,
  action = "",
  language = "en"
): Response {
  const heading = escapeHtml(title);
  const html = `<!doctype html><html lang="${escapeHtml(language)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${heading}</title>
<style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#17231f;color:#fff;
display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;box-sizing:border-box}
.card{max-width:440px;text-align:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);
border-radius:16px;padding:40px 32px}h1{font-size:22px;margin:0 0 8px}p{color:#b5c6be;margin:0 0 20px}
a{color:#74d8ca;text-decoration:none;font-weight:600}
button{background:#74d8ca;color:#17231f;border:0;border-radius:8px;padding:12px 20px;font-size:15px;
font-weight:600;cursor:pointer;margin-bottom:20px}</style></head>
<body><div class="card"><h1>${heading}</h1><p>${escapeHtml(message)}</p>${action}
<div><a href="https://www.backpackerportal.com">← Backpacker Portal</a></div></div></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
