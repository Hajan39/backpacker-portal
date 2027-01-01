/**
 * The look of every e-mail. Mail programs know little CSS: tables hold the
 * layout, styles are written on the elements, and Outlook ignores the corners.
 * The colours are those of src/theme.css in light; mail cannot read them there.
 */
const SITE = "https://www.backpackerportal.com";
const FONT =
  "font-family:Inter,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";

export type MailParts = {
  language: string;
  /** Plain text or HTML that is already escaped, like everything below. */
  title: string;
  /** The line a mail program shows next to the subject. */
  preview?: string;
  body?: string;
  action?: { label: string; url: string };
  footer?: string;
};

export const mailParagraph = (html: string): string =>
  `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#1a1f1d">${html}</p>`;

/** A code to copy by hand: large, and one piece for whoever copies it at once. */
export const mailCode = (code: string): string =>
  `<p style="margin:24px 0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:32px;line-height:1.3;font-weight:600;letter-spacing:0.15em;color:#1a1f1d">${code}</p>`;

export const mailLink = (label: string, url: string): string =>
  `<a href="${url}" style="color:#5a605c;text-decoration:underline">${label}</a>`;

export function mailDocument({
  language,
  title,
  preview,
  body = "",
  action,
  footer = "",
}: MailParts): string {
  const button = action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0"><tr><td style="border-radius:12px;background:#0f766e"><a href="${action.url}" style="display:inline-block;padding:14px 28px;${FONT};font-size:16px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none;border-radius:12px">${action.label}</a></td></tr></table>`
    : "";
  return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#faf9f7">
${preview ? `<div style="display:none;max-height:0;overflow:hidden">${preview}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 4px 16px"><a href="${SITE}" style="${FONT};font-size:17px;font-weight:600;color:#1a1f1d;text-decoration:none"><img src="${SITE}/icons/icon-192.png" width="36" height="36" alt="" style="border:0;border-radius:9px;vertical-align:middle;margin-right:10px">Backpacker <span style="color:#115e59">Portal</span></a></td></tr>
<tr><td style="background:#ffffff;border:1px solid #e6e4df;border-radius:16px;padding:32px 24px;${FONT}">
<h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;font-weight:600;letter-spacing:-0.02em;color:#1a1f1d">${title}</h1>
${body}${button}
</td></tr>
<tr><td style="padding:20px 4px 0;${FONT};font-size:13px;line-height:1.6;color:#5a605c">${footer ? `${footer}<br>` : ""}<a href="${SITE}" style="color:#5a605c">www.backpackerportal.com</a></td></tr>
</table>
</td></tr></table>
</body>
</html>`;
}
