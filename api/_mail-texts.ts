import { rows } from "./_member.js";
import { notificationTexts, type Texts } from "./_notification-texts.js";

/**
 * The words of the e-mails: those in public/locales, or what an administrator
 * put in their place in /admin/emails.
 */

export type TextsIn = (language: string) => Texts;

type Saved = { language: string; name: string; text: string };

const PLACEHOLDER = /\{\{(\w+)\}\}/g;

export const fill = (text: string, values: Record<string, string>): string =>
  text.replace(PLACEHOLDER, (_, name: string) => values[name] ?? "");

/** Never throws: an e-mail with the usual words is better than none. */
export async function mailTexts(): Promise<TextsIn> {
  let saved: Saved[] = [];
  try {
    saved = await rows<Saved>("mail_texts?select=language,name,text");
  } catch (error) {
    console.error("The changed texts of e-mails were not read:", error);
  }
  return (wanted) => {
    const language = Object.hasOwn(notificationTexts, wanted) ? wanted : "en";
    return {
      ...notificationTexts[language],
      ...Object.fromEntries(
        saved
          .filter((row) => row.language === language)
          .map(({ name, text }) => [name, text])
      ),
    };
  };
}
