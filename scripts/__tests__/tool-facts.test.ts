import { describe, expect, it } from "vitest";
import * as guides from "../../api/_guides.ts";
import { AU, CA, CHECKED_ON, GB, JP, NZ, SOURCES, type SourceId } from "../../src/pages/tools/facts.ts";

describe("facts", () => {
  it("quote the same official pages as the guides, checked the same day", () => {
    expect(CHECKED_ON).toBe(guides.CHECKED_ON);
    for (const [id, source] of Object.entries(SOURCES)) {
      if ("checked" in source) {
        continue; // Read for the tools alone, on the day given there.
      }
      expect(source, id).toEqual(guides.SOURCES[id as SourceId]);
    }
  });

  it("state figures the guides state too", async () => {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync("api/_guides.ts", "utf8");
    for (const figure of [
      `AUD ${AU.visaFee}`,
      `AUD ${AU.funds.toLocaleString("en")}`,
      `AUD ${AU.casualWage}`,
      `NZD ${NZ.visaFee}`,
      `NZD ${NZ.levy}`,
      `NZD ${NZ.funds.toLocaleString("en")}`,
      `CAN$${CA.iecFee}`,
      `CAN$${CA.permitFee}`,
      `CAN$${CA.funds.toLocaleString("en")}`,
      `GBP ${GB.visaFee}`,
      `GBP ${GB.surchargePerYear}`,
      `GBP ${GB.funds.toLocaleString("en")}`,
      `GBP ${GB.nextWage["21"]}`,
      `GBP ${GB.nextWage["18-20"]}`,
      `CZK ${JP.fundsWithFlight.toLocaleString("en")}`,
      `CZK ${JP.fundsWithoutFlight.toLocaleString("en")}`,
      `${(JP.taxRate * 100).toFixed(2)}%`,
    ]) {
      expect(text).toContain(figure);
    }
  });
});
