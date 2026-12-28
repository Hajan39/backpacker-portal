import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  buildJobParams,
  findJobs,
  MAX_JOB_OFFSET,
  parseOffset,
} from "../../api/_jobs.ts";
import { findListings } from "../../api/_listings.ts";
import handler from "../../api/jobs-landing.ts";

const search = (offset: string, format = "json") =>
  handler(
    new Request(
      `https://x.test/api/jobs-landing?format=${format}&offset=${offset}`
    )
  );

/** What PostgREST says when the page starts behind the last row. */
const behindTheEnd = () =>
  Promise.resolve(
    Response.json(
      { code: "PGRST103" },
      { status: 416, headers: { "content-range": "*/7" } }
    )
  );

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "public");
  vi.spyOn(console, "error").mockReturnValue(undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("takes whole numbers up to the limit and nothing else", () => {
  expect(parseOffset(null)).toBe(0);
  expect(parseOffset("")).toBe(0);
  expect(parseOffset("0")).toBe(0);
  expect(parseOffset("50")).toBe(50);
  expect(parseOffset(String(MAX_JOB_OFFSET))).toBe(MAX_JOB_OFFSET);
  for (const bad of ["-1", "NaN", "Infinity", "1e9", "1.5", "0x10", "abc"]) {
    expect(parseOffset(bad), bad).toBeNull();
  }
  expect(parseOffset(String(MAX_JOB_OFFSET + 1))).toBeNull();
  expect(parseOffset("9".repeat(400))).toBeNull();
});

it("never asks the database for an impossible page", () => {
  for (const offset of [Number.NaN, Number.POSITIVE_INFINITY, -5, 1e12]) {
    expect(buildJobParams({ offset }).has("offset")).toBe(false);
  }
  expect(buildJobParams({ offset: 50 }).get("offset")).toBe("50");
});

it("refuses such a page in every format before it asks the database", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  for (const format of ["json", "md", "rss"]) {
    const res = await search("999999999", format);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: `offset has to be a whole number from 0 to ${MAX_JOB_OFFSET}`,
    });
  }
  expect((await search("Infinity")).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});

it("a page behind the last job is empty, not a failure", async () => {
  vi.stubGlobal("fetch", vi.fn(behindTheEnd));
  const res = await search("500");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ total: 7, offset: 500, jobs: [] });
  expect(await findJobs({ offset: 50 })).toEqual({ jobs: [], total: 7 });
  expect(
    await findListings({ kind: "sale", limit: 10, offset: 20 })
  ).toEqual({ listings: [], total: 7 });
});

it("still reports a real failure", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(new Response("", { status: 500 })))
  );
  expect((await search("0")).status).toBe(503);
});
