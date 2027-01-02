import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { appShell, bootScreen } from "../../scripts/build/boot-screen";

const PRELOAD = /<link\s[^>]*rel="preload"[^>]*as="image"[^>]*>/g;

it("asks for the photo of the home page early, and on no other page", () => {
  const transform = bootScreen().transformIndexHtml as (html: string) => string;
  const home = transform(readFileSync("index.html", "utf8"));
  const [link, ...others] = home.match(PRELOAD) ?? [];
  expect(others).toEqual([]);
  expect(link).toContain('fetchpriority="high"');
  const photo = link?.match(/href="([^"]+)"/)?.[1];
  expect(home).toContain(`src="${photo}"`);
  expect(
    readFileSync("src/components/home/home-hero.tsx", "utf8")
  ).toContain(`src="${photo}"`);
  expect(appShell(home)).not.toMatch(PRELOAD);
});
