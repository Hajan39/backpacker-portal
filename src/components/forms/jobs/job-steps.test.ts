import type { TFunction } from "i18next";
import { expect, it } from "vitest";
import { EMPTY_JOB, jobProblems } from "./job-steps";

const t = ((key: string) => key) as unknown as TFunction;
const JOB = {
  ...EMPTY_JOB,
  title: "Apple picker",
  company: "Hill Orchard",
  location: "Nelson",
  description: "Picking apples.",
  category: "agriculture",
};

it("asks for the currency and the period once there is a pay", () => {
  expect(jobProblems(t, { ...JOB, salary_amount: "27" })).toEqual({
    salary_currency: "steps.required",
    salary_frequency: "steps.required",
  });
  expect(
    jobProblems(t, {
      ...JOB,
      salary_amount: "27",
      salary_currency: "NZD",
      salary_frequency: "hourly",
    })
  ).toEqual({});
});

it.each([null, "", "0"])("asks for neither without a pay: %s", (salary) => {
  expect(jobProblems(t, { ...JOB, salary_amount: salary })).toEqual({});
});
