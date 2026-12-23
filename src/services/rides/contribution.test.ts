import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contributionCap } from "./contribution";

const migration = readFileSync(
  "supabase/migrations/20261224000021_nearby_and_rides.sql",
  "utf8"
);

describe("contributionCap", () => {
  it("matches the limit the database enforces", () => {
    const body = migration.slice(
      migration.indexOf("function public.ride_contribution_cap"),
      migration.indexOf("end::numeric")
    );
    const groups = [...body.matchAll(/in \(([^)]+)\)\s+then (\d+)/g)];
    expect(groups).toHaveLength(3);
    for (const [, list, cap] of groups) {
      for (const [, code] of list.matchAll(/'([A-Z]{3})'/g)) {
        expect(contributionCap(code), code).toBe(Number(cap));
      }
    }
    expect(contributionCap("JPY")).toBe(Number(/else (\d+)/.exec(body)?.[1]));
  });
});
