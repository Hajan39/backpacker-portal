const CONTROL_CHARACTERS = /[^\P{Cc}\t\n\r]/gu;
const URLS = /(?:https?:\/\/|www\.)\S+/gi;
const EMAILS = /[\w.%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi;
const DEFAULT_MAX_LENGTH = 1000;
export const TAG_MAX_LENGTH = 50;

type SanitizeOptions = {
  maxLength?: number;
  allowUrls?: boolean;
  allowEmails?: boolean;
};

/**
 * Tidies what a member typed: no invisible characters, and no links or e-mail
 * addresses where they only serve spam. Everything else stays as written.
 * Showing it safely is up to the place that shows it: React escapes text.
 */
export function sanitizeText(
  input: string,
  {
    maxLength = DEFAULT_MAX_LENGTH,
    allowUrls = false,
    allowEmails = false,
  }: SanitizeOptions = {}
): string {
  let text = input.replace(CONTROL_CHARACTERS, "");
  if (!allowUrls) {
    text = text.replace(URLS, "");
  }
  if (!allowEmails) {
    text = text.replace(EMAILS, "");
  }
  return text.trim().slice(0, maxLength);
}

export function sanitizeTags(tags: string[]): string[] {
  return tags
    .map((tag) => sanitizeText(tag, { maxLength: TAG_MAX_LENGTH }))
    .filter(Boolean);
}
