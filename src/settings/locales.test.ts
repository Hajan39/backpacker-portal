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
