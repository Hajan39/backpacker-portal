import { describe, expect, it } from "vitest";
import {
  type CriteriaInput,
  toWatchCriteria,
  watchFromFilters,
  watchFromJobSearch,
  watchFromStaySearch,
} from "./watch-criteria";

const nothing = {
  kind: "listing",
  search: null,
  category: null,
  condition: null,
  min_price: null,
  max_price: null,
  currency: null,
  place: null,
  country: null,
  perks: [],
  duration: null,
  to_place: null,
  date_from: null,
  date_to: null,
};
const thing = (input: Omit<CriteriaInput, "kind">) =>
  toWatchCriteria({ kind: "listing", ...input });

describe("toWatchCriteria", () => {
  it("needs at least one criterion", () => {
    expect(thing({})).toBeNull();
    expect(thing({ search: "   ", currency: "NZD" })).toBeNull();
    expect(thing({ maxPrice: 0 })).toBeNull();
    expect(thing({ maxPrice: Number.NaN })).toBeNull();
    expect(thing({ category: "boats" })).toBeNull();
  });

  it("keeps a currency only together with a price", () => {
    expect(thing({ search: " van ", currency: "NZD" })).toEqual({
      ...nothing,
      search: "van",
    });
    expect(thing({ maxPrice: 5000, currency: "NZD" })).toEqual({
      ...nothing,
      max_price: 5000,
      currency: "NZD",
    });
  });

  it("cuts long texts to what the database takes", () => {
    expect(thing({ place: "a".repeat(150) })?.place).toHaveLength(
      100
    );
  });
});

describe("watchFromFilters", () => {
  it("follows the condition and the lowest price too", () => {
    expect(
      watchFromFilters({ condition: "good", min_price: 100, currency: "EUR" }, "")
    ).toEqual({
      ...nothing,
      condition: "good",
      min_price: 100,
      currency: "EUR",
    });
    expect(watchFromFilters({ condition: "broken" }, "")).toBeNull();
  });

  it("turns prices around that were typed the wrong way", () => {
    expect(
      watchFromFilters({ min_price: 500, max_price: 100 }, "")
    ).toMatchObject({ min_price: 100, max_price: 500 });
  });

  it("takes the search, category, highest price and place", () => {
    expect(
      watchFromFilters(
        { category: "vehicle", max_price: 5000, location: "Auckland" },
        'van, "camper"'
      )
    ).toEqual({
      ...nothing,
      search: "van   camper",
      category: "vehicle",
      max_price: 5000,
      currency: "CZK",
      place: "Auckland",
    });
  });

  it("has nothing to follow with a currency only", () => {
    expect(watchFromFilters({ currency: "EUR" }, "")).toBeNull();
  });
});

describe("jobs and rides", () => {
  it("keeps what the kind knows and drops the rest", () => {
    const everything = {
      search: "farm",
      category: "farm",
      maxPrice: 5,
      place: "Brno",
      country: "NZ",
      perks: ["ski", "unknown", "accommodation"],
      duration: "seasonal",
      toPlace: "Praha",
      dateFrom: "2027-02-01",
      dateTo: "2027-01-01",
    };
    expect(toWatchCriteria({ kind: "job", ...everything })).toEqual({
      ...nothing,
      kind: "job",
      search: "farm",
      category: "farm",
      place: "Brno",
      country: "NZ",
      perks: ["accommodation", "ski"],
      duration: "seasonal",
    });
    // Dates the wrong way round are turned.
    expect(toWatchCriteria({ kind: "ride", ...everything })).toEqual({
      ...nothing,
      kind: "ride",
      place: "Brno",
      to_place: "Praha",
      date_from: "2027-01-01",
      date_to: "2027-02-01",
    });
  });

  it("needs a town for a ride and any filter for a job", () => {
    expect(
      toWatchCriteria({ kind: "ride", dateFrom: "2027-01-01" })
    ).toBeNull();
    expect(watchFromJobSearch({})).toBeNull();
    expect(watchFromJobSearch({ perks: ["ski"] })?.perks).toEqual(["ski"]);
  });
});

describe("watchFromStaySearch", () => {
  it("takes the filters of the page", () => {
    expect(
      watchFromStaySearch({ kind: "work", country: "NZ", town: " Nelson, " })
    ).toEqual({
      ...nothing,
      kind: "stay",
      category: "work",
      country: "NZ",
      place: "Nelson",
    });
    expect(watchFromStaySearch({})).toBeNull();
  });

  it("does not take a category of something else", () => {
    expect(toWatchCriteria({ kind: "stay", category: "vehicle" })).toBeNull();
  });
});
