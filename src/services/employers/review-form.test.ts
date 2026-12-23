import { describe, expect, it } from "vitest";
import {
  EMPTY_DRAFT,
  type EmployerChoice,
  type ReviewDraft,
  reviewProblem,
  saveErrorKey,
} from "./review-form";

const now = new Date(2026, 11, 23);
const employer: EmployerChoice = {
  name: "Hill Orchard",
  town: "Nelson",
  country: "NZ",
  kind: "farm",
};
const draft: ReviewDraft = {
  ...EMPTY_DRAFT,
  from: "2026-02",
  to: "2026-04",
  role: "Picker",
  ratingPay: 4,
  ratingConditions: 3,
  wouldReturn: false,
  text: "Paid every Friday, long days in the sun.",
};

describe("reviewProblem", () => {
  it("accepts a complete review without accommodation", () => {
    expect(reviewProblem(employer, draft, now)).toBeNull();
  });

  it("needs the details of an employer that is new", () => {
    expect(reviewProblem({ ...employer, town: " " }, draft, now)).toBe(
      "required"
    );
    expect(
      reviewProblem({ ...employer, town: "", slug: "hill" }, draft, now)
    ).toBeNull();
  });

  it("needs an answer to working there again", () => {
    expect(
      reviewProblem(employer, { ...draft, wouldReturn: null }, now)
    ).toBe("required");
  });

  it("refuses months in the wrong order or in the future", () => {
    expect(reviewProblem(employer, { ...draft, to: "2026-01" }, now)).toBe(
      "dates"
    );
    expect(reviewProblem(employer, { ...draft, to: "2027-01" }, now)).toBe(
      "dates"
    );
  });

  it("counts the text without surrounding spaces", () => {
    const short = { ...draft, text: `   ${"a".repeat(29)}   ` };
    expect(reviewProblem(employer, short, now)).toBe("text");
    const long = { ...draft, text: "a".repeat(2001) };
    expect(reviewProblem(employer, long, now)).toBe("text");
  });
});

describe("saveErrorKey", () => {
  it("names the database refusals and hides the rest", () => {
    expect(saveErrorKey("54000")).toBe("limit");
    expect(saveErrorKey("23505")).toBe("duplicate");
    expect(saveErrorKey("XX000")).toBe("save");
    expect(saveErrorKey(undefined)).toBe("save");
  });
});
