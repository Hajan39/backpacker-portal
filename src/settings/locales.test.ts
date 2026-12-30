import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const DIR = "public/locales";

function flatten(value: unknown, path = ""): [string, string][] {
  return typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, child]) =>
        flatten(child, path ? `${path}.${key}` : key)
      )
    : [[path, String(value)]];
}
const read = (language: string, file: string) =>
  new Map(flatten(JSON.parse(readFileSync(`${DIR}/${language}/${file}`, "utf8"))));
const placeholders = (text = "") =>
  [...new Set(text.match(/\{\{\w+\}\}/g) ?? [])].sort().join();
// Languages differ in plural forms, so plural keys are compared by their stem.
const PLURAL = /_(zero|one|two|few|many|other)$/;
const stems = (texts: Map<string, string>) =>
  [...new Set([...texts.keys()].map((key) => key.replace(PLURAL, "")))].sort();

const languages = readdirSync(DIR);
const files = readdirSync(`${DIR}/en`);

/**
 * Legal texts are translated as a whole or not at all: a page half in English
 * helps nobody. useLegalLanguage() tells the reader and has to list the same.
 */
const LEGAL: Record<string, string[]> = {
  privacy: ["en", "cs", "es"],
  terms: ["en", "cs"],
};
const inEnglishOnly = (file: string, language: string, stem: string) =>
  file === "translation.json" &&
  LEGAL[stem.split(".")[0]]?.includes(language) === false;

describe.each(files)("%s", (file) => {
  const english = read("en", file);
  it.each(languages)("is complete in %s", (language) => {
    const texts = read(language, file);
    expect(stems(texts)).toEqual(
      stems(english).filter((stem) => !inEnglishOnly(file, language, stem))
    );
    // Without a form the language needs, i18next shows English instead.
    // Counts on the site are whole and far from a million.
    const rules = new Intl.PluralRules(language);
    const forms = new Set(
      Array.from({ length: 200 }, (_, count) => rules.select(count))
    );
    for (const key of texts.keys()) {
      if (PLURAL.test(key) && !texts.has(key.replace(PLURAL, ""))) {
        for (const form of forms) {
          expect([...texts.keys()]).toContain(
            key.replace(PLURAL, `_${form}`)
          );
        }
      }
    }
    for (const [key, text] of texts) {
      expect(text.trim(), key).not.toBe("");
      if (english.has(key) && !PLURAL.test(key)) {
        expect(placeholders(text), key).toBe(placeholders(english.get(key)));
      }
    }
  });
});

/** A link is called like the page it leads to. */
const SAME_NAMES = [
  ["translation", "areaLinks.employers", "employers", "list.title"],
  ["translation", "areaLinks.checklist", "checklist", "title"],
  ["translation", "areaLinks.carsale", "carsale", "title"],
  ["translation", "areaLinks.safety", "safety", "title"],
  ["translation", "areaLinks.questions", "questions", "title"],
  ["translation", "areaLinks.nearby", "nearby", "title"],
  ["translation", "areaLinks.rides", "rides", "title"],
  ["translation", "areaLinks.stays", "stays", "title"],
  ["translation", "areaLinks.budget", "budget", "title"],
  ["translation", "navigation.saved", "translation", "jobs.saved.title"],
  ["translation", "navigation.feedback", "translation", "feedback.pageTitle"],
];
// Everything outside of plain text except the star of ratings.
const EMOJI = /(?!\u2605)[\u2600-\u27BF\uFE0F\u{1F000}-\u{1FAFF}]/u;

describe.each(languages)("the texts in %s", (language) => {
  it("name links like their pages", () => {
    for (const [file, key, pageFile, pageKey] of SAME_NAMES) {
      expect(read(language, `${file}.json`).get(key), key).toBe(
        read(language, `${pageFile}.json`).get(pageKey)
      );
    }
  });
  it("have icons beside them, not emojis in them", () => {
    for (const file of files) {
      for (const [key, text] of read(language, file)) {
        expect(EMOJI.test(text), `${file} ${key}`).toBe(false);
      }
    }
  });
});

/** Words that slipped into the Czech texts before, with what to write instead. */
const NOT_CZECH: [wrong: RegExp, right: string][] = [
  [/poblízku/i, "poblíž"],
  [/(?<!b)lokac[eí]/i, "místo"],
  [/travel log/i, "cestovatelský příběh"],
  [/\btagy?\b/i, "štítek"],
  [/backpackerům/i, "cestovatelům"],
  [/(?<![\w@.{])email/i, "e-mail"],
  [/^(Zadejte|Potvrďte|Napište) (váš|vaše|vaši)\b/, "svůj, své, svou"],
];

it("Czech texts do without words nobody says", () => {
  for (const file of files) {
    for (const [key, text] of read("cs", file)) {
      for (const [wrong, right] of NOT_CZECH) {
        expect(wrong.test(text), `${file} ${key}: write "${right}"`).toBe(
          false
        );
      }
    }
  }
});

// The answer once sent people to their profile, where there is no such button.
it.each(languages)("says in %s where to delete the account", (language) => {
  const texts = read(language, "translation.json");
  const answer = texts.get("faq.items.remove.answer");
  expect(answer).toContain(texts.get("settings.title"));
  expect(answer).toContain(texts.get("settings.account.delete"));
});
