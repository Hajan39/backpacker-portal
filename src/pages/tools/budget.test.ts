import { describe, expect, it } from "vitest";
import {
  calculate,
  estimateTax,
  fieldValues,
  minimumWage,
  parseBudgetSearch,
  visaCost,
} from "./budget";
import { GB } from "./facts";

const none = {
  accommodation: 0,
  food: 0,
  transport: 0,
  other: 0,
  visa: 0,
  flight: 0,
  insurance: 0,
  wage: 0,
};

describe("minimum wage", () => {
  it("changes on the day the new rate starts", () => {
    expect(minimumWage("IE", "2026-12-31")?.amount).toBe(14.15);
    expect(minimumWage("IE", "2027-01-01")?.amount).toBe(14.94);
  });

  it("depends on the region, and is not guessed without one", () => {
    expect(minimumWage("CA", "2026-12-23", "ON")?.amount).toBe(17.95);
    expect(minimumWage("CA", "2026-12-23")).toBeUndefined();
    expect(minimumWage("JP", "2026-12-23")).toBeUndefined();
    expect(minimumWage("GB", "2026-12-23")?.amount).toBe(12.71);
    expect(minimumWage("GB", "2026-12-23", "18-20")?.amount).toBe(10.85);
  });
});

describe("tax", () => {
  it("is 15% of an Australian working holiday maker's first 45,000", () => {
    expect(estimateTax("AU", 10_000, 10)).toMatchObject({
      kind: "estimate",
      amount: 1500,
    });
    expect(estimateTax("AU", 45_000, 40)).toMatchObject({ amount: 6750 });
    expect(estimateTax("AU", 45_001, 40).kind).toBe("beforeTax");
  });

  it("is 20.42% in Japan for a stay of under a year", () => {
    const tax = estimateTax("JP", 500_000, 10);
    expect(tax.kind === "estimate" && tax.amount).toBeCloseTo(102_100);
    expect(estimateTax("JP", 500_000, 52).kind).toBe("beforeTax");
  });

  it("is taken by slices in New Zealand, with the ACC levy", () => {
    const tax = estimateTax("NZ", 20_000, 20);
    // 15,600 at 10.5%, 4,400 at 17.5% and 1.75% of everything.
    expect(tax.kind === "estimate" && tax.amount).toBeCloseTo(
      1638 + 770 + 350
    );
    expect(estimateTax("NZ", 80_000, 52).kind).toBe("beforeTax");
  });

  it("is not estimated anywhere else", () => {
    for (const country of ["CA", "GB", "IE"] as const) {
      expect(estimateTax(country, 10_000, 10).kind).toBe("beforeTax");
    }
  });
});

it("works out what is left", () => {
  const result = calculate({
    ...none,
    country: "AU",
    weeks: 10,
    hours: 40,
    wage: 25,
    food: 100,
    accommodation: 200,
    flight: 1000,
  });
  expect(result).toMatchObject({
    gross: 10_000,
    living: 3000,
    oneOff: 1000,
    left: 4500,
  });
});

describe("address", () => {
  it("drops values that make no sense", () => {
    expect(
      parseBudgetSearch({
        country: "XX",
        weeks: 500,
        hours: -1,
        wage: "abc",
        food: Number.NaN,
        region: "ON",
      })
    ).toEqual({});
  });

  it("keeps valid ones, including a field emptied on purpose", () => {
    const search = { country: "CA", region: "ON", weeks: 8, wage: "" };
    expect(parseBudgetSearch(search)).toEqual(search);
  });

  it("prefills only what an official page states", () => {
    const values = fieldValues({ country: "NZ" }, "2026-12-23");
    expect(values).toMatchObject({ wage: 23.95, visa: 870, flight: "" });
    expect(values).toMatchObject({ accommodation: "", food: "" });
    expect(fieldValues({ wage: "" }, "2026-12-23").wage).toBe("");
    expect(visaCost("IE")).toBeUndefined();
  });
});

describe("visa cost", () => {
  it("adds the British health surcharge for every year of the visa", () => {
    expect(visaCost("GB")).toBe(
      GB.visaFee + GB.surchargePerYear + GB.surchargePerYear
    );
    expect(GB.visaYears).toBe(2);
    expect(visaCost("IE")).toBeUndefined();
  });
});
