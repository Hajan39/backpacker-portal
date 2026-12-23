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
// Each addition has a file of its own; translation.json has its own check.
const files = readdirSync(`${DIR}/en`).filter((f) => f !== "translation.json");

describe.each(files)("%s", (file) => {
  const english = read("en", file);
  it.each(languages)("is complete in %s", (language) => {
    const texts = read(language, file);
    expect(stems(texts)).toEqual(stems(english));
    for (const [key, text] of texts) {
      expect(text.trim(), key).not.toBe("");
      if (english.has(key) && !PLURAL.test(key)) {
        expect(placeholders(text), key).toBe(placeholders(english.get(key)));
      }
    }
  });
});
