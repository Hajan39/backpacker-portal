import { afterEach, expect, it, vi } from "vitest";
import { isJobExpired } from "./job-expiry";

afterEach(() => {
  vi.useRealTimers();
});

it("shows an ad through its last day", () => {
  vi.useFakeTimers({ now: new Date("2026-05-10T15:00:00Z") });
  expect(isJobExpired({ valid_until: "2026-05-09" })).toBe(true);
  expect(isJobExpired({ valid_until: "2026-05-10" })).toBe(false);
  expect(isJobExpired({ valid_until: "2026-05-11" })).toBe(false);
  expect(isJobExpired({ valid_until: null })).toBe(false);
  expect(isJobExpired({})).toBe(false);

  it("is over once it was closed, whatever its last day says", () => {
    expect(
      isJobExpired({ valid_until: "2999-01-01", closed_at: "2026-01-01" })
    ).toBe(true);
    expect(isJobExpired({ valid_until: "2999-01-01", closed_at: null })).toBe(
      false
    );
  });
});
