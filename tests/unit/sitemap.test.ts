import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import handler from "../../api/sitemap";

const row = {
  id: "abc",
  slug: "farm",
  updated_at: "2026-12-20T00:00:00Z",
  // Long enough for a place outdoors to be worth finding.
  note: "A flat meadow above the village. ".repeat(4),
};
const fetchMock = vi.fn();
let empty: string[] = [];

beforeEach(() => {
  empty = [];
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  fetchMock.mockReset().mockImplementation((url: string) => {
    const table = new URL(url).pathname.split("/").at(-1) ?? "";
    return Promise.resolve(Response.json(empty.includes(table) ? [] : [row]));
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const open = (part = "") =>
  handler(new Request(`https://site.test/api/sitemap${part && `?part=${part}`}`));
const named = async () =>
  [...(await (await open()).text()).matchAll(/sitemap-(\w+)\.xml/g)].map(
    ([, name]) => name
  );

it("names every part that holds something, and the site serves each", async () => {
  const names = await named();
  expect(names).toContain("members");
  expect(names).toContain("listings");
  expect(names).toContain("spots");
  const { rewrites } = JSON.parse(readFileSync("routes.json", "utf8")) as {
    rewrites: { source: string }[];
  };
  const served = rewrites
    .find(({ source }) => source.startsWith("/sitemap-:part("))
    ?.source.match(/\((.*)\)/)?.[1]
    .split("|");
  expect(names.filter((name) => !served?.includes(name))).toEqual([]);
  for (const name of served ?? []) {
    expect((await open(name)).status, name).toBe(200);
  }
});

it("leaves empty parts out", async () => {
  empty = ["public_portfolios", "listings"];
  const names = await named();
  expect(names).not.toContain("members");
  expect(names).not.toContain("listings");
});

it("lists profiles under their own address", async () => {
  expect(await (await open("members")).text()).toContain(
    "https://www.backpackerportal.com/users/abc</loc>"
  );
});

it("tells a search engine to come back when the database fails", async () => {
  fetchMock.mockImplementation(() =>
    Promise.resolve(new Response("", { status: 500 }))
  );
  expect((await open()).status).toBe(503);
  expect((await open("nothing")).status).toBe(404);
});
