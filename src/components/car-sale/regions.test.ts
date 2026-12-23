import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readPrefill } from "./contract";
import { QUESTIONS, REGIONS } from "./regions";

const OFFICIAL_HOSTS =
  /(\.gov\.au|^nt\.gov\.au|\.govt\.nz|^www\.icbc\.com|^www\.alberta\.ca|^www\.ontario\.ca|\.gouv\.qc\.ca|^www\.gov\.uk|^www\.gov\.ie)$/;
const official = (address: string) => {
  const url = new URL(address);
  return url.protocol === "https:" && OFFICIAL_HOSTS.test(url.hostname);
};
const texts = JSON.parse(
  readFileSync("public/locales/en/carsale.json", "utf8")
);

describe("car sale regions", () => {
  it("has unique ids and official https links", () => {
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(REGIONS.length);
    for (const region of REGIONS) {
      expect(region.authorities.length, region.id).toBeGreaterThan(0);
      for (const { url } of region.authorities) {
        expect(official(url), url).toBe(true);
      }
    }
  });

  it("gives every fact an official source, a check date and a sentence", () => {
    for (const fact of REGIONS.flatMap((r) => r.facts)) {
      expect(official(fact.source), fact.source).toBe(true);
      expect(fact.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const sentence: string = texts.fact[fact.key];
      expect(sentence, fact.key).toBeTruthy();
      const wanted = [...sentence.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
      expect(Object.keys(fact.params ?? {}).sort(), fact.key).toEqual(
        [...new Set(wanted)].sort()
      );
    }
  });

  it("answers only questions of its own side, once per sentence", () => {
    for (const region of REGIONS) {
      const keys = region.facts.map((f) => `${f.side}.${f.key}`);
      expect(new Set(keys).size, region.id).toBe(keys.length);
      for (const { side, answers } of region.facts) {
        if (answers) {
          expect(QUESTIONS[side]).toContain(answers);
        }
      }
    }
  });

  it("uses every sentence", () => {
    const used = REGIONS.flatMap((r) => r.facts.map((f) => f.key));
    expect(Object.keys(texts.fact).sort()).toEqual([...new Set(used)].sort());
  });
});

describe("readPrefill", () => {
  it("takes vehicle data only", () => {
    expect(
      readPrefill({
        year: 2015,
        make: "Toyota",
        vin: "X",
        sellerName: "Y",
        price: null,
      })
    ).toEqual({ year: "2015", make: "Toyota" });
  });
});
