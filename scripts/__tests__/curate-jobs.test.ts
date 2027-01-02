import { describe, expect, it } from "vitest";
import { type CuratedJob, curate } from "../job-scrapers/curate-jobs.ts";
import { detectDuration } from "../shared/parsing-utils.ts";

const job = (id: string, over: Partial<CuratedJob> = {}): CuratedJob => ({
  id,
  title: "Fruit Picker",
  company: "Orchard Co",
  location: `Town ${id}`,
  description: "Harvest work",
  category: "agriculture",
  duration: "",
  country: "AU",
  source: "adzuna",
  salary_frequency: null,
  listed: true,
  ...over,
});

const hidden = (jobs: CuratedJob[]) =>
  curate(jobs)
    .filter((c) => c.patch.listed === false)
    .map((c) => c.id);

describe("curate", () => {
  it("leaves good jobs alone", () => {
    expect(curate([job("1"), job("2", { company: "Other" })])).toEqual([]);
  });

  it("hides jobs that are not for travellers and shows them again if rules change", () => {
    expect(hidden([job("1", { title: "Surgical Technologist" })])).toEqual([
      "1",
    ]);
    expect(curate([job("1", { listed: false })])).toEqual([
      { id: "1", patch: { listed: true } },
    ]);
  });

  it("hides work for Christmas once it is over, until autumn", () => {
    const santa = job("1", { title: "Seasonal Christmas Photographer" });
    const on = (day: string) => curate([santa], new Date(day));
    expect(on("2027-01-01")).toEqual([{ id: "1", patch: { listed: false } }]);
    expect(on("2026-12-01")).not.toContainEqual({
      id: "1",
      patch: { listed: false },
    });
  });

  it("keeps the three newest copies of an advert per country", () => {
    const copies = ["1", "2", "3", "4", "5"].map((id) => job(id));
    expect(hidden(copies)).toEqual(["4", "5"]);
    expect(hidden([...copies.slice(0, 3), job("nz", { country: "NZ" })])).toEqual(
      []
    );
  });

  it("shows one advert per place, ignoring case and punctuation", () => {
    expect(
      hidden([
        job("1", { location: "Napier" }),
        job("2", { location: "napier", title: "FRUIT-PICKER" }),
      ])
    ).toEqual(["2"]);
  });

  it("corrects a guessed category and an unstated permanent contract", () => {
    expect(
      curate([
        job("1", { title: "Kiwifruit Picking", category: "remote" }),
        job("2", { duration: "permanent" }),
      ])
    ).toEqual([
      { id: "1", patch: { category: "agriculture" } },
      { id: "2", patch: { duration: "" } },
    ]);
  });
});

describe("detectDuration", () => {
  it.each([
    ["3 month temp role", "1-3 months"],
    ["a 6-month contract", "3-6 months"],
    ["4 to 8 months fixed term", "6+ months"],
    ["The contract is for 5 months", "3-6 months"],
    ["This is a permanent position", "permanent"],
    ["12 months experience in a kitchen", ""],
    ["Winter 26/27, you will sign a contract", ""],
  ])("%s → %j", (text, expected) => {
    expect(detectDuration(text)).toBe(expected);
  });
});
