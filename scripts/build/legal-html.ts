/**
 * The legal pages as plain HTML in English, written into their files by
 * boot-screen.ts. The app replaces it with the same text when it starts.
 */
import { readFileSync } from "node:fs";
import { escapeHtml } from "../../api/_jobs";
import {
  cookiesParts,
  type LegalPart,
  privacyParts,
  type Translate,
  termsParts,
} from "../../src/settings/legal-texts";

const PLACEHOLDER = /\{\{(\w+)\}\}/g;

/** The English texts. A text that is missing stops the build. */
function english(): Translate {
  const texts = JSON.parse(
    readFileSync("public/locales/en/translation.json", "utf8")
  );
  return (key, values = {}) => {
    const text = key
      .split(".")
      .reduce((part: unknown, name) => (part as never)?.[name], texts);
    if (typeof text !== "string") {
      throw new Error(`legal-html: no text for ${key}`);
    }
    return text.replace(PLACEHOLDER, (_, name) => {
      if (values[name] === undefined) {
        throw new Error(`legal-html: no ${name} for ${key}`);
      }
      return values[name];
    });
  };
}

const line = (item: NonNullable<LegalPart["items"]>[number]) =>
  typeof item === "string"
    ? escapeHtml(item)
    : `<strong>${escapeHtml(item.name)}:</strong> ${escapeHtml(item.text)}`;

const html = (parts: LegalPart[]) =>
  parts
    .map(({ title, sub, text = [], items = [] }) => {
      const tag = sub ? "h3" : "h2";
      const list = items.map((item) => `<li>${line(item)}</li>`).join("");
      return [
        `<${tag} class="mt-6 mb-2 font-semibold text-foreground text-xl">${escapeHtml(title)}</${tag}>`,
        ...text.map(
          (part) => `<p class="text-muted-foreground">${escapeHtml(part)}</p>`
        ),
        list &&
          `<ul class="mt-2 list-disc space-y-2 pl-5 text-muted-foreground">${list}</ul>`,
      ].join("");
    })
    .join("");

export function legalHtml(): Record<string, string> {
  const t = english();
  const captcha = Boolean(process.env.VITE_TURNSTILE_SITE_KEY);
  return {
    "/legal/terms-of-service": html(termsParts(t, "en")),
    "/legal/privacy-policy": html(privacyParts(t, "en", captcha)),
    "/legal/cookies": html(cookiesParts(t)),
  };
}
