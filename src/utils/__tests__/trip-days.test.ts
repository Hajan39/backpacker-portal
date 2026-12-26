import { expect, it } from "vitest";
import { tripDays } from "../trip-days";

it("counts the first and the last day", () => {
  expect(tripDays("2026-03-01", "2026-03-01")).toBe(1);
  expect(tripDays("2026-03-28", "2026-04-02")).toBe(6);
  expect(tripDays("2026-03-02", "2026-03-01")).toBeNull();
  expect(tripDays("2026-03-02", null)).toBeNull();
});
