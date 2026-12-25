import { expect, it } from "vitest";
import { CHECKED_ON, isStale, SAFETY } from "./safety";

it("warns when nobody has looked at the numbers for a year", () => {
  expect(isStale(CHECKED_ON)).toBe(false);
  expect(isStale("2027-12-25")).toBe(false);
  expect(isStale("2027-12-26")).toBe(true);
});

it("gives an official source for every number", () => {
  const official =
    /^https:\/\/([a-z0-9-]+\.)*(gov\.uk|gov\.au|govt\.nz|adventuresmart\.nz|gc\.ca|canada\.ca|gov\.ie|hse\.ie|112\.ie|japan\.travel|go\.jp)\//;
  for (const { lines, pages } of Object.values(SAFETY)) {
    expect(lines.some(({ kind }) => kind === "all" || kind === "police")).toBe(
      true
    );
    expect(pages.length).toBeGreaterThan(0);
    for (const { url } of [...lines.map(({ source }) => source), ...pages]) {
      expect(url).toMatch(official);
    }
  }
});
