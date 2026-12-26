/**
 * The look of every e-mail. Mail programs know little CSS: tables hold the
 * layout, styles are written on the elements, and Outlook ignores the corners.
 */
const SITE = "https://www.backpackerportal.com";
const FONT = "font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif";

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
  `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#3d4f47">${html}</p>`;

export const mailLink = (label: string, url: string): string =>
  `<a href="${url}" style="color:#52645c;text-decoration:underline">${label}</a>`;

export function mailDocument({
  language,
  title,
  preview,
  body = "",
  action,
  footer = "",
}: MailParts): string {
  const button = action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0"><tr><td style="border-radius:10px;background:#0f766e"><a href="${action.url}" style="display:inline-block;padding:14px 28px;${FONT};font-size:16px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none;border-radius:10px">${action.label}</a></td></tr></table>`
    : "";
  return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f4f7f5">
${preview ? `<div style="display:none;max-height:0;overflow:hidden">${preview}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f7f5"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 4px 16px"><a href="${SITE}" style="${FONT};font-size:17px;font-weight:700;color:#14231d;text-decoration:none"><img src="${SITE}/icons/icon-192.png" width="36" height="36" alt="" style="border:0;border-radius:9px;vertical-align:middle;margin-right:10px">Backpacker <span style="color:#0f766e">Portal</span></a></td></tr>
<tr><td style="background:#ffffff;border:1px solid #dfe7e3;border-top:4px solid #0f766e;border-radius:14px;padding:28px 24px 32px;${FONT}">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.35;font-weight:700;color:#14231d">${title}</h1>
${body}${button}
</td></tr>
<tr><td style="padding:20px 4px 0;${FONT};font-size:13px;line-height:1.6;color:#52645c">${footer ? `${footer}<br>` : ""}<a href="${SITE}" style="color:#52645c">www.backpackerportal.com</a></td></tr>
</table>
</td></tr></table>
</body>
</html>`;
}
