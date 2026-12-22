import { describe, expect, it } from "vitest";
import {
  countryFlag,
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

  it("formats dates relatively and flags from country codes", () => {
    const now = Date.parse("2026-12-22T12:00:00Z");
    expect(relativeDate("2026-12-19T11:00:00Z", "en", now)).toBe("3 days ago");
    expect(relativeDate("2026-12-22T11:00:00Z", "en", now)).toBe("today");
    expect(relativeDate(null, "en", now)).toBeNull();
    expect(countryFlag("AU")).toBe("🇦🇺");
    expect(countryFlag(null)).toBe("");
  });
});
