import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { LIST_PAGES } from "../../api/_lists";
import { pageFile, publicPages } from "../../scripts/build/boot-screen";

const SHELL = `<head><title>
  Home</title><meta
  property="og:title"
  content="Home"
><meta name="description" content="Home"></head><body><div id="root"></div></body>`;
const rewrites: { source: string; destination: string }[] = JSON.parse(
  readFileSync("routes.json", "utf8")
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

it("sends exactly these files from routes.json", () => {
  const sent = rewrites
    .filter(({ destination }) => destination.startsWith("/pages/"))
    .map(({ source, destination }) => [source, destination]);
  // The list of adverts is written into the same file on the way.
  const lists = rewrites.flatMap(({ source, destination }) => {
    const list = destination.split("/api/render?list=")[1];
    return list ? [[source, LIST_PAGES[list as keyof typeof LIST_PAGES]]] : [];
  });
  expect(lists).toHaveLength(Object.keys(LIST_PAGES).length);
  const all = [...new Map([...lists, ...sent] as [string, string][])];
  const written = Object.keys(publicPages(SHELL)).map((path) => [
    path,
    pageFile(path),
  ]);
  expect(all.sort()).toEqual(written.sort());
});

it("covers every page of the static sitemap", () => {
  const source = readFileSync("api/sitemap.ts", "utf8");
  const table = source.match(/STATIC_PAGES[^{]*\{([\s\S]*?)\n\};/)?.[1] ?? "";
  const listed = [...table.matchAll(/^ {2}"([^"]+)"/gm)]
    .map(([, path]) => path)
    .filter((path) => path !== "/");
  expect(listed.length).toBeGreaterThan(15);
  // The sitemap names the reviews of employers once there are some, and only
  // members see rides.
  const left = ["/employers", "/rides"];
  expect(Object.keys(publicPages(SHELL)).sort()).toEqual(
    [...listed, ...left].sort()
  );
});

// Search engines, assistants and people without JavaScript read only this.
it.each([
  ["/legal/terms-of-service", "These Terms are governed by Czech law"],
  ["/legal/privacy-policy", "company ID 06328229"],
  ["/legal/cookies", "backpacker-portal-auth"],
])("writes the whole text of %s into its HTML", (path, sentence) => {
  const html = publicPages(SHELL)[path];
  expect(html).toContain(sentence);
  expect(html).not.toContain("{{");
  expect(html.length).toBeGreaterThan(4000);
});
