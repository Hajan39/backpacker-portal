import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { pageFile, publicPages } from "../../scripts/build/boot-screen";

const SHELL = `<head><title>
  Home</title><meta
  property="og:title"
  content="Home"
><meta name="description" content="Home"></head><body></body>`;
const rewrites: { source: string; destination: string }[] = JSON.parse(
  readFileSync("vercel.json", "utf8")
).rewrites;

it("gives every public page its own title, preview and address", () => {
  const pages = Object.entries(publicPages(SHELL));
  expect(pages.length).toBeGreaterThan(15);
  const titles = pages.map(([path, html]) => {
    expect(html).not.toContain("Home");
    expect(html).not.toContain("undefined");
    expect(html).toContain(
      `<link rel="canonical" href="https://www.backpackerportal.com${path}">`
    );
    return html.match(/<title>(.+) \| Backpacker Portal<\/title>/)?.[1];
  });
  expect(titles).not.toContain(undefined);
  expect(new Set(titles).size).toBe(pages.length);
});

it("sends exactly these files from vercel.json", () => {
  const sent = rewrites
    .filter(({ destination }) => destination.startsWith("/pages/"))
    .map(({ source, destination }) => [source, destination]);
  const written = Object.keys(publicPages(SHELL)).map((path) => [
    path,
    pageFile(path),
  ]);
  expect(sent.sort()).toEqual(written.sort());
});

it("covers every page of the static sitemap", () => {
  const source = readFileSync("api/sitemap.ts", "utf8");
  const table = source.match(/STATIC_PAGES[^{]*\{([\s\S]*?)\n\};/)?.[1] ?? "";
  const listed = [...table.matchAll(/^ {2}"([^"]+)"/gm)]
    .map(([, path]) => path)
    .filter((path) => path !== "/");
  expect(listed.length).toBeGreaterThan(15);
  expect(Object.keys(publicPages(SHELL)).sort()).toEqual(listed.sort());
});
