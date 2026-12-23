import { describe, expect, it } from "vitest";
import { addMonths, earliestToday, formatDay } from "./local-date";

describe("local dates", () => {
  it("does not call a day past before it is past everywhere", () => {
    expect(earliestToday(Date.parse("2026-03-10T11:59:00Z"))).toBe(
      "2026-03-09"
    );
    expect(earliestToday(Date.parse("2026-03-10T12:00:00Z"))).toBe(
      "2026-03-10"
    );
  });

  it("adds months the way the database does", () => {
    expect(addMonths("2026-01-05", 12)).toBe("2027-01-05");
    expect(addMonths("2028-02-29", 12)).toBe("2029-02-28");
  });

  it("shows the day that was stored", () => {
    expect(formatDay("2026-01-05", "en-GB")).toBe("5 Jan 2026");
  });
});
