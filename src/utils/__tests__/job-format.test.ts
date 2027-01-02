import { describe, expect, it } from "vitest";
import {
  currencyOfPlace,
  jobPlace,
  isTruncated,
  relativeDate,
  textBlocks,
} from "../job-format";

describe("job formatting", () => {
  it("splits plain text into paragraphs and bullets", () => {
    expect(
      textBlocks("About us\nsecond line\n\n- cook\n- clean\nAlso: • a • b")
    ).toEqual([
      { type: "paragraph", text: "About us\nsecond line" },
      { type: "list", items: ["cook", "clean"] },
      { type: "paragraph", text: "Also:" },
      { type: "list", items: ["a", "b"] },
    ]);
  });

  it("notices text cut by the source", () => {
    expect(isTruncated("We need a chef who…")).toBe(true);
    expect(isTruncated("We need a chef who... ")).toBe(true);
    expect(isTruncated("We need a chef.")).toBe(false);
  });

  it("formats dates relatively", () => {
    const now = Date.parse("2026-12-22T12:00:00Z");
    expect(relativeDate("2026-12-19T11:00:00Z", "en", now)).toBe("3 days ago");
    expect(relativeDate("2026-12-22T11:00:00Z", "en", now)).toBe("today");
    expect(relativeDate(null, "en", now)).toBeNull();
  });

  it("names the country once, in the language of the reader", () => {
    const place = (location: string | null, country: string | null) =>
      jobPlace({ location, country }, "cs");
    expect(place("Hastings", "NZ")).toBe("Hastings, Nový Zéland");
    expect(place("Hastings, New Zealand", "NZ")).toBe("Hastings, New Zealand");
    expect(place("Denver, CO, USA", "US")).toBe("Denver, CO, USA");
    expect(place("Queenstown, Neuseeland", "NZ")).toBe("Queenstown, Neuseeland");
    expect(place("London, UK", "GB")).toBe("London, UK");
    expect(place(null, "AU")).toBe("Austrálie");
    expect(place("Remote", null)).toBe("Remote");
    expect(place(null, null)).toBe("");
  });
});

describe("the currency a job is paid in", () => {
  it.each([
    ["Hastings, New Zealand", "NZD"],
    ["Hastings, Nový Zéland", "NZD"],
    ["Hastings, NZ", "NZD"],
    ["Sydney, New South Wales, Australia", "AUD"],
    ["Belfast, Northern Ireland", "GBP"],
    ["Galway, Ireland", "EUR"],
    ["Praha, Česko", "CZK"],
  ])("follows the country of %s", (place, currency) => {
    expect(currencyOfPlace(place)).toBe(currency);
  });

  it.each(["Nelson", "Sydney, New South Wales", "", "Lima, Peru"])(
    "is not guessed from %s",
    (place) => {
      expect(currencyOfPlace(place)).toBeNull();
    }
  );
});
