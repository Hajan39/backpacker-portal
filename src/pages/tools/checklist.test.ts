import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  groupDates,
  isDay,
  itemsFor,
  loadSaved,
  saveSaved,
} from "./checklist";
import { COUNTRY_CODES } from "./facts";

const texts = JSON.parse(
  readFileSync("public/locales/en/checklist.json", "utf8")
).items as Record<string, string>;

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("items", () => {
  it.each(COUNTRY_CODES)("have every sentence and figure for %s", (country) => {
    const items = itemsFor(country);
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    for (const item of items) {
      const sentence = texts[item.text];
      expect(sentence, item.text).toBeDefined();
      const wanted = [...sentence.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
      expect(Object.keys(item.params?.("en") ?? {}), item.text).toEqual(
        expect.arrayContaining(wanted)
      );
    }
  });
});

describe("dates", () => {
  it("counts the groups back from the departure, across years", () => {
    expect(groupDates("2027-02-01")).toEqual({
      early: { to: "2026-12-07" },
      middle: { from: "2026-12-07", to: "2027-01-18" },
      last: { from: "2027-01-18", to: "2027-02-01" },
      arrival: { from: "2027-02-01" },
    });
  });

  it("accepts only real days", () => {
    expect(isDay("2028-02-29")).toBe(true);
    for (const value of ["2027-02-29", "2027-13-01", "soon", "", 5]) {
      expect(isDay(value)).toBe(false);
    }
  });
});

describe("storage", () => {
  it("keeps ticks per country", () => {
    saveSaved("AU", { done: ["visa"], date: "2027-02-01" });
    expect(loadSaved("AU")).toEqual({ done: ["visa"], date: "2027-02-01" });
    expect(loadSaved("NZ")).toEqual({ done: [], date: "" });
  });

  it("survives junk and a blocked storage", () => {
    localStorage.setItem("checklist:AU", "{not json");
    expect(loadSaved("AU")).toEqual({ done: [], date: "" });
    localStorage.setItem("checklist:AU", '{"done":[1,"a"],"date":"x"}');
    expect(loadSaved("AU")).toEqual({ done: ["a"], date: "" });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => saveSaved("AU", { done: [], date: "" })).not.toThrow();
    expect(loadSaved("AU")).toEqual({ done: [], date: "" });
  });
});
