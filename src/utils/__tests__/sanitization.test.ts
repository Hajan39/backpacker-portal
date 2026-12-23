import { describe, expect, it } from "vitest";
import { sanitizeTags, sanitizeText } from "../sanitization";

describe("sanitizeText", () => {
  it.each([
    "Příliš žluťoučký kůň, 日本語, ไทย, €20 👍🏽",
    "Pay < 30 $/h, > 38 h a week",
    "Season = summer. Data: see below (evaluation (short) included)",
    "First line\n\tsecond line",
  ])("keeps ordinary text as written: %s", (text) => {
    expect(sanitizeText(text)).toBe(text);
  });

  it("removes invisible control characters", () => {
    expect(sanitizeText(" a\u0000b\u009Fc ")).toBe("abc");
  });

  it("removes links and addresses unless they are allowed", () => {
    const text = "Write to me@farm.co.nz or www.farm.co.nz/jobs";
    expect(sanitizeText(text)).toBe("Write to  or");
    expect(sanitizeText(text, { allowUrls: true, allowEmails: true })).toBe(
      text
    );
  });

  it("limits the length", () => {
    expect(sanitizeText("abcdef", { maxLength: 3 })).toBe("abc");
  });
});

it("drops empty tags", () => {
  expect(sanitizeTags([" surf ", " ", "yoga"])).toEqual(["surf", "yoga"]);
});
