import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { page as listPage } from "../../api/_lists";
import { page } from "../../api/_page";
import { bootScreen, scriptPolicy } from "../../scripts/build/boot-screen";

/*
 * Only scripts whose hash is in routes.json run. After a change of one this test
 * fails and says which hash belongs there.
 */
const SCRIPTS = /<script(?![^>]*\s(?:src=|type="application\/))[^>]*>([\s\S]*?)<\/script>/g;
const HASHES = /'(sha256-[^']+)'/g;

const transform = bootScreen().transformIndexHtml as (html: string) => string;
const errorPages = readdirSync("public")
  .filter((name) => name.endsWith(".html"))
  .map((name) => readFileSync(`public/${name}`, "utf8"));
const pages = [
  transform(readFileSync("index.html", "utf8")),
  listPage("Jobs", "All of them", []),
  await page("Title", "Text").text(),
  ...errorPages,
];

const hashOf = (script: string) =>
  `sha256-${createHash("sha256").update(script).digest("base64")}`;
const used = new Set(
  pages.flatMap((html) =>
    [...html.matchAll(SCRIPTS)].map(([, script]) => hashOf(script))
  )
);
const allowed = [...scriptPolicy().matchAll(HASHES)].map(([, hash]) => hash);

it("names every script of ours, and none that is gone", () => {
  expect(used.size).toBeGreaterThan(3);
  expect([...allowed].sort()).toEqual([...used].sort());
});

it("lets no other script in a page run", () => {
  expect(scriptPolicy()).not.toMatch(/unsafe-(inline|eval|hashes)|\*(\s|$)|data:/);
  for (const html of pages) {
    expect(html).not.toMatch(/<[^>]+\son[a-z]+\s*=/i);
  }
});
