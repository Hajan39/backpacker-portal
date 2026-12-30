import { expect, it, vi } from "vitest";

vi.mock("@/settings/supabase", () => ({ supabase: {} }));

import { CATEGORIES } from "@/components/admin/ad-form";
import { LISTING_CATEGORIES } from "@/types/listings";
import { JOB_CATEGORIES } from "@/utils/constants";
import { GUIDES } from "../../../api/_guides";
import {
  AD_URL,
  filledAdTexts,
  GUIDE_THEMES,
  pickAd,
  type RunningAd,
  themeOf,
} from "./ads-service";

const words = (title: string) => ({ title, text: "Text", button: "Go" });
const ad = (id: string, change: Partial<RunningAd> = {}): RunningAd => ({
  id,
  advertiser: "Partner",
  kind: "paid",
  place: "everywhere",
  category: null,
  country: null,
  url: "https://partner.example",
  texts: { en: words("Hello") },
  ...change,
});
const guides = { place: "guides", language: "en" } as const;
const DAY = 86_400_000;

it("shows an advert only where it belongs", () => {
  expect(pickAd([], guides)).toBeNull();
  expect(pickAd([ad("a", { place: "jobs" })], guides)).toBeNull();
  expect(pickAd([ad("a", { country: "JP" })], guides)).toBeNull();
  expect(
    pickAd([ad("a", { country: "JP" })], { ...guides, country: "CA" })
  ).toBeNull();
  expect(pickAd([ad("a", { place: "guides" })], guides)?.id).toBe("a");
});

it("prefers the country of the page", () => {
  const ads = [ad("all"), ad("japan", { country: "JP" })];
  for (const day of [0, 1, 2]) {
    expect(pickAd(ads, { ...guides, country: "JP" }, day * DAY)?.id).toBe(
      "japan"
    );
  }
});

it("speaks the language of the reader or English", () => {
  const texts = { cs: words("Ahoj"), en: words("Hello") };
  const at = (language: string, given: RunningAd["texts"]) =>
    pickAd([ad("a", { texts: given })], { place: "jobs", language });
  expect(at("cs", texts)).toMatchObject({
    language: "cs",
    text: { title: "Ahoj" },
  });
  expect(at("de", texts)).toMatchObject({ language: "en" });
  expect(at("de", { cs: words("Ahoj") })).toBeNull();
});

it("gives several adverts turns by days", () => {
  const ads = [ad("a"), ad("b")];
  const on = (day: number) => pickAd(ads, guides, day * DAY + 5)?.id;
  expect([on(0), on(1), on(2)]).toEqual(["a", "b", "a"]);
});

it("refuses half of a language and drops an empty one", () => {
  const empty = { title: " ", text: "", button: "" };
  expect(filledAdTexts({ en: words(" Hello "), cs: empty })).toEqual({
    en: words("Hello"),
  });
  expect(filledAdTexts({ en: { ...words("Hello"), button: "" } })).toBeNull();
  expect(filledAdTexts({ cs: empty })).toBeNull();
});

it("takes only plain https links", () => {
  expect(AD_URL.test("https://partner.example/a?ref=1#x")).toBe(true);
  for (const url of [
    "http://partner.example",
    "javascript:alert(1)",
    "https://me:word@partner.example",
    "https://partner.example/a b",
    "https://partner",
  ]) {
    expect(AD_URL.test(url), url).toBe(false);
  }
});

it("shows an advert for a category only there, and before the others", () => {
  const ads = [
    ad("all"),
    ad("japan", { country: "JP" }),
    ad("cars", { place: "market", category: "vehicle" }),
  ];
  const at = (category?: string, country?: string) =>
    [0, 1, 2].map(
      (day) =>
        pickAd(
          ads,
          { place: "market", language: "en", category, country },
          day * DAY
        )?.id
    );
  expect(at("vehicle", "JP")).toEqual(["cars", "cars", "cars"]);
  expect(at("books", "JP")).toEqual(["japan", "japan", "japan"]);
  expect(at()).toEqual(["all", "all", "all"]);
});

it("offers every category there is", () => {
  const names = (place: keyof typeof CATEGORIES) =>
    Object.keys(CATEGORIES[place]).sort();
  expect(names("jobs")).toEqual(JOB_CATEGORIES.map((c) => c.value).sort());
  expect(names("market")).toEqual(Object.values(LISTING_CATEGORIES).sort());
  expect(names("guides")).toEqual(Object.keys(GUIDE_THEMES).sort());
  // A new guide needs a theme.
  for (const { slug } of GUIDES) {
    expect(themeOf(slug), slug).toBeDefined();
  }
});
