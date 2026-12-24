import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonth,
  countDays,
  isFree,
  localToday,
  rentalProblem,
  rentalTotal,
  weeksOf,
} from "../rental-days";
import { needsMe } from "../rentals-service";

const OFFER = {
  min_days: 2,
  max_days: 5,
  available_from: "2027-03-05",
  available_to: "2027-04-10",
};
const TAKEN = [{ first_day: "2027-03-20", last_day: "2027-03-22" }];
const TODAY = "2027-03-01";

describe("days", () => {
  it("counts the first and the last one", () => {
    expect(countDays("2027-03-05", "2027-03-05")).toBe(1);
    expect(countDays("2027-02-27", "2027-03-02")).toBe(4);
  });

  it("neither loses nor gains a day when the clocks change", () => {
    // Europe on 28 March 2027, New Zealand on 4 April 2027.
    expect(countDays("2027-03-27", "2027-03-29")).toBe(3);
    expect(addDays("2027-03-27", 2)).toBe("2027-03-29");
    expect(countDays("2027-04-03", "2027-04-05")).toBe(3);
  });

  it("takes today from the clock of the person", () => {
    expect(localToday(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
    expect(localToday(new Date(2027, 0, 5, 0, 1))).toBe("2027-01-05");
  });

  it("lays a month out from Monday to Sunday", () => {
    const weeks = weeksOf("2027-02");
    expect(weeks).toHaveLength(4);
    expect(weeks[0][0]).toBe("2027-02-01");
    expect(weeks[3][6]).toBe("2027-02-28");
    const may = weeksOf("2027-05");
    expect(may[0]).toEqual([null, null, null, null, null, "2027-05-01", "2027-05-02"]);
    expect(may.flat().filter(Boolean)).toHaveLength(31);
    expect(addMonth("2026-12", 1)).toBe("2027-01");
    expect(addMonth("2027-01", -1)).toBe("2026-12");
  });
});

describe("a rental", () => {
  it("costs whole cents", () => {
    expect(rentalTotal(10.1, 3)).toBe(30.3);
    expect(rentalTotal(0.07, 3)).toBe(0.21);
    expect(rentalTotal(0, 5)).toBe(0);
  });

  it("needs days that nobody has", () => {
    expect(isFree("2027-03-18", "2027-03-19", TAKEN)).toBe(true);
    expect(isFree("2027-03-18", "2027-03-20", TAKEN)).toBe(false);
    expect(isFree("2027-03-22", "2027-03-24", TAKEN)).toBe(false);
    expect(isFree("2027-03-21", "2027-03-21", TAKEN)).toBe(false);
    expect(isFree("2027-03-23", "2027-03-24", TAKEN)).toBe(true);
  });

  it.each([
    ["2027-03-10", "2027-03-12", null],
    ["", "2027-03-12", "rental_dates"],
    ["2027-03-12", "2027-03-10", "rental_dates"],
    ["2027-02-20", "2027-02-22", "rental_dates"],
    ["2027-03-04", "2027-03-06", "rental_dates"],
    ["2027-04-09", "2027-04-11", "rental_dates"],
    ["2027-03-10", "2027-03-10", "rental_length"],
    ["2027-03-10", "2027-03-15", "rental_length"],
    ["2027-03-19", "2027-03-20", "rental_taken"],
  ])("from %s to %s: %s", (first, last, problem) => {
    expect(rentalProblem(first, last, OFFER, TAKEN, TODAY)).toBe(problem);
  });

  it("knows whose turn it is", () => {
    const rental = {
      owner_id: "owner",
      first_day: "2027-03-10",
      last_day: "2027-03-12",
    };
    const turns = (status: string, today: string) =>
      ["owner", "borrower"].filter((id) =>
        needsMe({ ...rental, status }, id, today)
      );
    expect(turns("pending", TODAY)).toEqual(["owner"]);
    expect(turns("approved", TODAY)).toEqual([]);
    expect(turns("approved", "2027-03-10")).toEqual(["owner"]);
    expect(turns("active", "2027-03-11")).toEqual([]);
    expect(turns("active", "2027-03-12")).toEqual(["borrower"]);
    expect(turns("returned", "2027-03-12")).toEqual(["owner"]);
    expect(turns("completed", "2027-03-12")).toEqual([]);
  });
});
