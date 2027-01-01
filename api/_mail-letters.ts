import { escapeHtml } from "./_jobs.js";
import type { Mail } from "./_mail.js";
import { mailCode, mailDocument, mailParagraph } from "./_mail-design.js";
import { fill } from "./_mail-texts.js";
import type { Texts } from "./_notification-texts.js";

/** E-mails that ask to press one button. The address comes unescaped. */
export function newsletterMail(
  to: string,
  language: string,
  texts: Texts,
  url: string
): Mail {
  return {
    to,
    subject: texts.confirm_title,
    html: mailDocument({
      language,
      title: escapeHtml(texts.confirm_title),
      body: mailParagraph(escapeHtml(texts.confirm_text)),
      action: {
        label: escapeHtml(texts.confirm_action),
        url: escapeHtml(url),
      },
    }),
  };
}

export type SignInKind =
  | "confirmation"
  | "recovery"
  | "email_change"
  | "magic_link";

/** The same as supabase/templates, which Supabase sends without our hook. */
export function signInLetter(
  kind: SignInKind,
  to: string,
  language: string,
  texts: Texts,
  open: { url: string } | { code: string },
  change: { from: string; to: string }
): Mail {
  const title = texts[`auth_${kind}_title`];
  const text = `${texts[`auth_${kind}_text`]} ${texts.auth_ignore}`;
  return {
    to,
    subject: title,
    html: mailDocument({
      language,
      title: escapeHtml(title),
      body:
        mailParagraph(escapeHtml(fill(text, change))) +
        ("code" in open ? mailCode(escapeHtml(open.code)) : ""),
      ...("url" in open && {
        action: {
          label: escapeHtml(texts[`auth_${kind}_action`]),
          url: escapeHtml(open.url),
        },
      }),
    }),
  };
}
