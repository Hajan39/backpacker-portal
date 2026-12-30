import { describe, expect, it } from "vitest";
import { checkStay, EMPTY_STAY, toStayValues } from "./stay-form";

const FREE = {
  ...EMPTY_STAY,
  kind: "free" as const,
  title: "Couch near the beach",
  description: "A quiet couch, ten minutes from the beach.",
  town: " Nelson ",
  country_code: "NZ",
};
const WORK = {
  ...FREE,
  kind: "work" as const,
  tasks: "Feeding the chickens",
  hours_per_week: "20",
  days_per_week: "5",
};
const problems = (values: typeof EMPTY_STAY) => {
  const checked = checkStay(values);
  return "problems" in checked ? checked.problems : {};
};

describe("an offer of a place to stay", () => {
  it("for free is saved without anything about work", () => {
    const checked = checkStay({
      ...FREE,
      tasks: "left over",
      hours_per_week: "99",
    });
    expect(checked).toMatchObject({
      row: { town: "Nelson", tasks: null, hours_per_week: null, pay_per_week: null },
    });
  });

  it("for work says what, how many hours and how many days", () => {
    expect(problems({ ...FREE, kind: "work" })).toEqual({
      tasks: "tasks",
      hours_per_week: "hours",
      days_per_week: "days",
    });
    expect(problems({ ...WORK, hours_per_week: "26" })).toEqual({
      hours_per_week: "hours",
    });
    expect(problems({ ...WORK, days_per_week: "7" })).toEqual({
      days_per_week: "days",
    });
  });

  it("has a currency only with money", () => {
    expect(checkStay(WORK)).toMatchObject({ row: { currency: null } });
    expect(checkStay({ ...WORK, pay_per_week: "50,50" })).toMatchObject({
      row: { pay_per_week: 50.5, currency: "NZD" },
    });
    expect(problems({ ...WORK, pay_per_week: "0" })).toEqual({
      pay_per_week: "pay",
    });
  });

  it("does not end before it starts", () => {
    expect(
      problems({
        ...FREE,
        available_from: "2027-02-01",
        available_to: "2027-01-01",
        min_nights: "10",
        max_nights: "3",
      })
    ).toEqual({ available_to: "dates", max_nights: "nights" });
  });

  it("names every field that is missing", () => {
    expect(Object.keys(problems({ ...EMPTY_STAY, kind: "free" })).sort()).toEqual(
      ["country_code", "description", "title", "town"]
    );
  });

  it("opens for a change as it was saved", () => {
    const values = {
      ...WORK,
      perks: { ...WORK.perks, meals: true },
      pay_per_week: "50",
      min_nights: "7",
    };
    const checked = checkStay(values);
    expect("row" in checked && toStayValues(checked.row)).toEqual({
      ...values,
      town: "Nelson",
    });
  });
});
