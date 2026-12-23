import { describe, expect, it } from "vitest";
import type { Job } from "@/types/jobs";
import { pickVaried } from "./job-picks";

const job = (id: string, title: string, company: string, country: string) =>
  ({ id, title, company, country }) as Job;
const ids = (jobs: Job[]) => jobs.map((j) => j.id).join("");

describe("pickVaried", () => {
  it("takes countries in turn and skips repeated companies and titles", () => {
    const jobs = [
      job("a", "Cook", "Camp", "CA"),
      job("b", "Guide", "Camp", "CA"),
      job("c", "Cook ", "Lodge", "CA"),
      job("d", "Skier", "Hill", "CA"),
      job("e", "Picker", "", "NZ"),
      job("f", "Packer", "", "NZ"),
    ];
    expect(ids(pickVaried(jobs, 3))).toBe("aed");
    expect(ids(pickVaried(jobs, 9))).toBe("aedf");
  });

  it("copes with no jobs", () => {
    expect(pickVaried([], 6)).toEqual([]);
  });
});
