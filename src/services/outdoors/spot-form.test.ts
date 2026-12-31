import { describe, expect, it } from "vitest";
import { checkSpot, EMPTY_SPOT, toSpotValues } from "./spot-form";

const TENT = {
  ...EMPTY_SPOT,
  name: " By the river ",
  note: "Flat grass, two tents fit.",
  lat: "50.8123456789",
  lng: "14,3",
};
const problems = (values: typeof EMPTY_SPOT) => {
  const checked = checkSpot(values);
  return "problems" in checked ? checked.problems : {};
};

describe("a place outside", () => {
  it("is saved with a tidy name and point", () => {
    expect(checkSpot(TENT)).toEqual({
      row: {
        kind: "tent",
        name: "By the river",
        note: "Flat grass, two tents fit.",
        lat: 50.812_346,
        lng: 14.3,
        access: "unknown",
        free: null,
      },
    });
  });

  it("says whether it is free only when somebody knows", () => {
    expect(checkSpot({ ...TENT, price: "free" })).toMatchObject({
      row: { free: true },
    });
    expect(checkSpot({ ...TENT, price: "paid" })).toMatchObject({
      row: { free: false },
    });
  });

  it("names every field that is missing", () => {
    expect(problems(EMPTY_SPOT)).toEqual({
      name: "name",
      note: "note",
      lat: "point",
      lng: "point",
    });
  });

  it.each([
    ["91", "14"],
    ["50", "-180.5"],
    ["north", "14"],
  ])("refuses the point %s, %s", (lat, lng) => {
    expect(Object.values(problems({ ...TENT, lat, lng }))).toEqual(["point"]);
  });

  it("opens for a change as it was saved", () => {
    const values = {
      ...TENT,
      name: "By the river",
      lat: "50.8",
      lng: "14.3",
      price: "paid" as const,
    };
    const checked = checkSpot(values);
    expect("row" in checked && toSpotValues(checked.row)).toEqual(values);
  });
});
