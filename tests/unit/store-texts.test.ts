import { readdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

/** Sources of the limits: docs/mobile-app.md. */
const CHARACTERS = {
  "name.txt": 30,
  "subtitle.txt": 30,
  "short-description.txt": 80,
  "promotional-text.txt": 170,
  "description.txt": 4000,
  // Of Google Play; App Store allows more.
  "release-notes.txt": 500,
};
const KEYWORD_BYTES = 100;
const PICTURES = {
  "app-store/iphone-6.9": [1320, 2868],
  "app-store/iphone-6.3": [1206, 2622],
  "google-play/phone": [1080, 2340],
};
const read = (path: string) => readFileSync(`store/${path}`, "utf8").trim();

describe.each(["en", "cs"])("texts for the stores, %s", (language) => {
  it.each(Object.entries(CHARACTERS))("%s fits", (file, limit) => {
    const { length } = [...read(`texts/${language}/${file}`)];
    expect(length).toBeGreaterThan(0);
    expect(length).toBeLessThanOrEqual(limit);
  });

  it("keywords fit in bytes and have no spaces", () => {
    const words = read(`texts/${language}/keywords.txt`);
    expect(Buffer.byteLength(words)).toBeLessThanOrEqual(KEYWORD_BYTES);
    expect(words).not.toContain(" ");
  });

  it.each(Object.entries(PICTURES))("pictures of %s have its size", async (folder, size) => {
    const files = readdirSync(`store/${folder}/${language}`);
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const file of files) {
      const picture = await sharp(`store/${folder}/${language}/${file}`).metadata();
      expect([picture.width, picture.height], file).toEqual(size);
      expect(picture.hasAlpha, file).toBe(false);
    }
  });

  it("the banner of Google Play has its size", async () => {
    const banner = await sharp(`store/google-play/feature-${language}.png`).metadata();
    expect([banner.width, banner.height, banner.hasAlpha]).toEqual([1024, 500, false]);
  });
});
