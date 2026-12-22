import { describe, expect, it } from "vitest";
import { jobSearchHref, parseJobSearch, toJobFilters } from "../job-search";

describe("job search URL", () => {
  it("reads every filter", () => {
    expect(
      parseJobSearch(
        "?q=barista&category=hospitality&location=Perth&country=au&perks=ski,accommodation"
      )
    ).toEqual({
      q: "barista",
      category: "hospitality",
      location: "Perth",
      country: "AU",
      perks: ["accommodation", "ski"],
    });
  });

  it("ignores junk", () => {
    expect(
      parseJobSearch("?q=%20&country=Australia&perks=free_beer,,ski,ski&x=1")
    ).toEqual({ perks: ["ski"] });
  });

  it("writes a shareable link that reads back the same", () => {
    const search = {
      q: "fruit picking",
      country: "NZ",
      perks: ["accommodation" as const, "seasonal" as const],
      duration: "1-3 months",
    };
    const href = jobSearchHref(search);
    expect(href).toBe(
      "/marketplace/jobs?q=fruit+picking&country=NZ&duration=1-3+months&perks=accommodation,seasonal"
    );
    expect(parseJobSearch(href.slice(href.indexOf("?")))).toEqual(search);
  });

  it("has no query string without filters", () => {
    expect(jobSearchHref({ perks: [], q: "" })).toBe("/marketplace/jobs");
  });

  it("maps the keyword to the text filter", () => {
    expect(toJobFilters({ q: "chef", country: "CA" })).toEqual({
      title: "chef",
      country: "CA",
    });
  });
});
