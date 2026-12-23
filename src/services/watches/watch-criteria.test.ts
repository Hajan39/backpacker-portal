import { describe, expect, it } from "vitest";
import { toWatchCriteria, watchFromFilters } from "./watch-criteria";

const nothing = {
  search: null,
  category: null,
  max_price: null,
  currency: null,
  place: null,
};

describe("toWatchCriteria", () => {
  it("needs at least one criterion", () => {
    expect(toWatchCriteria({})).toBeNull();
    expect(toWatchCriteria({ search: "   ", currency: "NZD" })).toBeNull();
    expect(toWatchCriteria({ maxPrice: 0 })).toBeNull();
    expect(toWatchCriteria({ maxPrice: Number.NaN })).toBeNull();
    expect(toWatchCriteria({ category: "boats" })).toBeNull();
  });

  it("keeps a currency only together with a price", () => {
    expect(toWatchCriteria({ search: " van ", currency: "NZD" })).toEqual({
      ...nothing,
      search: "van",
    });
    expect(toWatchCriteria({ maxPrice: 5000, currency: "NZD" })).toEqual({
      ...nothing,
      max_price: 5000,
      currency: "NZD",
    });
  });

  it("cuts long texts to what the database takes", () => {
    expect(toWatchCriteria({ place: "a".repeat(150) })?.place).toHaveLength(
      100
    );
  });
});

describe("watchFromFilters", () => {
  it("takes the search, category, highest price and place", () => {
    expect(
      watchFromFilters(
        { category: "vehicle", max_price: 5000, location: "Auckland" },
        'van, "camper"'
      )
    ).toEqual({
      search: "van   camper",
      category: "vehicle",
      max_price: 5000,
      currency: "CZK",
      place: "Auckland",
    });
  });

  it("has nothing to follow with other filters only", () => {
    expect(
      watchFromFilters(
        { condition: "good", min_price: 100, currency: "EUR" },
        ""
      )
    ).toBeNull();
  });
});
