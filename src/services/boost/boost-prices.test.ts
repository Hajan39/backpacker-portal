import { expect, it, vi } from "vitest";

vi.mock("@/settings/supabase", () => ({ supabase: {} }));

import { type BoostDiscount, centsOf, isDiscountOver } from "./boost-prices";

it("reads a price the way people write it", () => {
  expect(centsOf("99")).toBe(9900);
  expect(centsOf(" 99,5 ")).toBe(9950);
  expect(centsOf("1.05")).toBe(105);
  for (const text of ["", "0", "0,99", "-5", "1 000", "99,999", "abc"]) {
    expect(centsOf(text), text).toBeNull();
  }
});

it("knows when a discount is over", () => {
  const discount: BoostDiscount = {
    id: "a",
    code: null,
    percent: 50,
    kind: null,
    people: 40,
    ends_on: "2027-01-31",
    ended_at: null,
    used: 39,
  };
  const over = (change: Partial<BoostDiscount>) =>
    isDiscountOver({ ...discount, ...change }, "2027-01-31");
  expect(over({})).toBe(false);
  expect(over({ people: null, ends_on: null })).toBe(false);
  expect(over({ used: 40 })).toBe(true);
  expect(over({ ends_on: "2027-01-30" })).toBe(true);
  expect(over({ ended_at: "2027-01-01T00:00:00Z" })).toBe(true);
});
