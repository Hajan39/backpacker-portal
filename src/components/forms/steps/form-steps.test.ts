import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { EMPTY_JOB, jobProblems, jobSteps } from "../jobs/job-steps";
import {
  emptyListing,
  type ListingValues,
  listingProblems,
  listingSteps,
  PhotosNotUploaded,
  refusedListingField,
} from "../listings/listing-steps";
import {
  EMPTY_PLAN,
  travelPlanProblems,
  travelPlanSteps,
} from "../travel/travel-plan-steps";
import { furthestStep, refusedField, stepOf, withTyped } from "./form-step";

const t = ((key: string) => key) as unknown as TFunction;
const fieldsOf = (steps: { fields: readonly string[] }[]) =>
  steps.flatMap(({ fields }) => fields).sort();

describe("every field belongs to exactly one step", () => {
  const { vehicleDetails, ...rest } = emptyListing();
  const ofVehicle = [
    "typedEquipment",
    ...Object.keys(vehicleDetails).map((name) => `vehicleDetails.${name}`),
  ];
  const all = [...new Set([...Object.keys(rest), ...ofVehicle])].sort();
  const ofThing = all.filter((name) => !ofVehicle.includes(name));

  it.each([true, false])("of an advert, editing: %s", (editing) => {
    expect(fieldsOf(listingSteps(t, true, editing))).toEqual(all);
    expect(fieldsOf(listingSteps(t, false, editing))).toEqual(ofThing);
  });
  it.each([true, false])("of a job, editing: %s", (editing) => {
    expect(fieldsOf(jobSteps(t, editing))).toEqual(
      Object.keys(EMPTY_JOB).sort()
    );
  });
  it("of a trip; stops and people are changed elsewhere later", () => {
    const names = Object.keys(EMPTY_PLAN).sort();
    expect(fieldsOf(travelPlanSteps(t, false))).toEqual(names);
    expect(fieldsOf(travelPlanSteps(t, true))).toEqual(
      names.filter(
        (name) => !["itinerary", "typedStop", "participant_ids"].includes(name)
      )
    );
  });
  it("and there are three to five steps, the last one to check", () => {
    for (const steps of [
      listingSteps(t, true, false),
      listingSteps(t, false, false),
      jobSteps(t, false),
      travelPlanSteps(t, false),
    ]) {
      expect(steps.length).toBeGreaterThanOrEqual(3);
      expect(steps.length).toBeLessThanOrEqual(5);
      expect(steps.at(-1)?.name).toBe("check");
    }
  });
});

describe("what is wrong", () => {
  const listing = (change: Partial<ListingValues> = {}): ListingValues => ({
    ...emptyListing(),
    category: "other",
    title: "Van",
    description: "Good",
    price: 10,
    ...change,
  });
  const vehicle = (change: Partial<ListingValues["vehicleDetails"]>) =>
    Object.keys(
      listingProblems(
        t,
        listing({
          category: "vehicle",
          vehicleDetails: {
            ...emptyListing().vehicleDetails,
            make: "Toyota",
            model: "Hiace",
            ...change,
          },
        })
      )
    );

  it("in an advert", () => {
    expect(listingProblems(t, listing())).toEqual({});
    expect(Object.keys(listingProblems(t, emptyListing()))).toEqual([
      "category",
      "title",
      "description",
      "price",
    ]);
    expect(listingProblems(t, listing({ price: 0, forSale: false }))).toEqual(
      {}
    );
  });
  it.each([
    [{}, []],
    [{ make: "", model: "" }, ["vehicleDetails.make", "vehicleDetails.model"]],
    [{ year: 1899 }, ["vehicleDetails.year"]],
    [{ year: new Date().getFullYear() + 2 }, ["vehicleDetails.year"]],
    [{ year: 1900 }, []],
    [{ mileage_km: -1 }, ["vehicleDetails.mileage_km"]],
    [{ mileage_km: 1.5 }, ["vehicleDetails.mileage_km"]],
  ])("in a vehicle with %j", (change, wrong) => {
    expect(vehicle(change)).toEqual(wrong);
  });
  it("in a job", () => {
    expect(Object.keys(jobProblems(t, EMPTY_JOB)).sort()).toEqual([
      "category",
      "company",
      "description",
      "location",
      "title",
    ]);
    for (const [salary, wrong] of [
      ["", false],
      ["1200", false],
      ["-1", true],
      ["12.5", true],
    ] as const) {
      const { salary_amount } = jobProblems(t, {
        ...EMPTY_JOB,
        salary_amount: salary,
      });
      expect(Boolean(salary_amount), salary).toBe(wrong);
    }
  });
  it("in a trip", () => {
    const trip = { ...EMPTY_PLAN, title: "Iceland", start_date: "2027-06-10" };
    expect(travelPlanProblems(t, trip)).toEqual({});
    expect(
      Object.keys(travelPlanProblems(t, { ...trip, end_date: "2027-06-09" }))
    ).toEqual(["end_date"]);
  });
});

it("asks for the category of a new advert on the first step", () => {
  const steps = listingSteps(t, false, false);
  const written = { ...emptyListing(), title: "Tent", description: "Green" };
  expect(furthestStep(steps, listingProblems(t, written))).toBe(0);
  expect(
    furthestStep(steps, listingProblems(t, { ...written, category: "other" }))
  ).toBe(stepOf(steps, "price"));
});

it("opens no step after one with a mistake", () => {
  const steps = listingSteps(t, false, false);
  expect(furthestStep(steps, { title: "x", price: "y" })).toBe(1);
  expect(furthestStep(steps, { price: "y" })).toBe(2);
  expect(furthestStep(steps, {})).toBe(3);
  expect(stepOf(steps, "price")).toBe(2);
});

it("adds the word that was only typed, once", () => {
  expect(withTyped(["GPS"], " Bed ")).toEqual(["GPS", "Bed"]);
  expect(withTyped(["GPS"], "GPS")).toEqual(["GPS"]);
  expect(withTyped(["GPS"], " ")).toEqual(["GPS"]);
});

describe("finds the field that was refused", () => {
  it.each([
    ['null value in column "company" of relation "jobs"', "company"],
    ['violates check constraint "jobs_title_check"', "title"],
    ["permission denied", undefined],
  ])("%s", (message, field) => {
    expect(refusedField(new Error(message), ["title", "company"])).toBe(field);
  });
  it.each([
    [new PhotosNotUploaded(), "photos"],
    [new Error("Failed to update listing: rental_vehicle"), "category"],
    [new Error("Failed to create listing: too_long"), "description"],
    [new Error("Failed to add vehicle details: x"), "vehicleDetails.make"],
    [new Error("Failed to update sale: x"), "price"],
    [new Error("Failed to create listing: too_many_writes"), undefined],
  ])("%s", (error, field) => {
    expect(refusedListingField(error, true)).toBe(field);
  });
});
