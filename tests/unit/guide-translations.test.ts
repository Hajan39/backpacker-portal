import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  type Block,
  GUIDE_LANGUAGES,
  GUIDES,
  LABELS,
} from "../../api/_guides";

const DIR = "public/guide-texts";
const LANGUAGES = readdirSync("public/locales").filter((l) => l !== "en");

const blockTexts = (block: Block): string[] => {
  if (block.type === "p") {
    return [block.text];
  }
  return block.type === "table"
    ? [...block.head, ...block.rows.flat()]
    : block.items;
};

const TEXTS = [
  ...new Set([
    ...Object.values(LABELS),
    ...GUIDES.flatMap((guide) => [
      guide.title,
      guide.description,
      ...guide.answer.flatMap(blockTexts),
      ...guide.sections.flatMap(({ heading, blocks }) => [
        heading,
        ...blocks.flatMap(blockTexts),
      ]),
      ...guide.faq.flatMap(({ q, a }) => [q, a]),
      ...guide.jobs.map(({ label }) => label),
    ]),
  ]),
];

const links = (text: string) =>
  [...text.matchAll(/\]\(([^)]*)\)/g)].map(([, href]) => href).sort();

/** The digits of every number: "5,000", "5 000" and "5.000" are the same. */
const numbers = (text: string) =>
  text
    .replace(/\]\([^)]*\)/g, "]")
    .replace(/(\d)[.,\s\u00a0\u202f’](?=\d)/g, "$1")
    .match(/\d+/g) ?? [];

const marks = (text: string) => [
  text.split("**").length,
  ...(text.match(/\{\{\w+\}\}/g) ?? []),
  ...links(text),
];

describe("guides in other languages", () => {
  it("cover every language of the site", () => {
    expect([...GUIDE_LANGUAGES].sort()).toEqual([...LANGUAGES].sort());
    const { rewrites } = JSON.parse(readFileSync("vercel.json", "utf8"));
    const rule = `/:lang(${GUIDE_LANGUAGES.join("|")})/guides`;
    const sources = rewrites.map((r: { source: string }) => r.source);
    expect(sources).toContain(rule);
    expect(sources).toContain(`${rule}/:slug`);
  });

  it.each(LANGUAGES)("%s says the same as the English text", (language) => {
    const texts: Record<string, string> = JSON.parse(
      readFileSync(`${DIR}/${language}.json`, "utf8")
    );
    expect(Object.keys(texts).sort()).toEqual([...TEXTS].sort());
    for (const [english, text] of Object.entries(texts)) {
      expect(text.trim(), english).not.toBe("");
      expect(marks(text), english).toEqual(marks(english));
      const left = numbers(text);
      for (const number of numbers(english)) {
        const at = left.indexOf(number);
        expect(at, `${number} in: ${text}`).toBeGreaterThanOrEqual(0);
        left.splice(at, 1);
      }
      // A language may repeat a number, or write a month or "three" as one.
      expect(
        left.filter(
          (number) =>
            Number(number) > 12 && !numbers(english).includes(number)
        ),
        `${english}\n${text}`
      ).toEqual([]);
    }
  });
});
