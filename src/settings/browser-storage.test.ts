import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { BROWSER_STORAGE } from "./browser-storage";

const CACHE = /const CACHE = "([^"]+)"/;

// The browser tests see what pages store, but not what the service worker does.
it("names the cache of the service worker", () => {
  const cache = readFileSync("public/sw.js", "utf8").match(CACHE)?.[1];
  const listed = BROWSER_STORAGE.filter(({ where }) => where === "cache");
  expect(listed.flatMap(({ names }) => names)).toEqual([cache]);
});

it("lists everything once", () => {
  const all = BROWSER_STORAGE.flatMap(({ names, where }) =>
    names.map((name) => `${where} ${name}`)
  );
  expect(new Set(all).size).toBe(all.length);
});

it("knows no cookie but those of Google Analytics", () => {
  const cookies = BROWSER_STORAGE.filter(({ where }) => where === "cookie");
  expect(cookies.map(({ provider }) => provider)).toEqual(["Google"]);
});
