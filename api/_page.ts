import { escapeHtml } from "./_jobs.js";
import { THEME_SCRIPT, THEME_STYLE } from "./_site.js";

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
<style>${THEME_STYLE}body{font-family:Inter,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--page);color:var(--text);
display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;box-sizing:border-box;line-height:1.6}
.card{max-width:440px;text-align:center;background:var(--surface);border:1px solid var(--line);
border-radius:16px;padding:40px 32px}h1{font-size:24px;line-height:1.3;font-weight:600;letter-spacing:-.02em;margin:0 0 8px}p{color:var(--muted);margin:0 0 20px}
a{display:inline-flex;align-items:center;min-height:44px;color:var(--link);font-weight:600}
button{min-height:44px;background:#0f766e;color:#fff;border:0;border-radius:12px;padding:0 20px;font:inherit;
font-weight:600;cursor:pointer;margin-bottom:20px}</style><script>${THEME_SCRIPT}</script></head>
<body><div class="card"><h1>${heading}</h1><p>${escapeHtml(message)}</p>${action}
<div><a href="https://www.backpackerportal.com">← Backpacker Portal</a></div></div></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
