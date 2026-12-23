import {
  AU,
  CA,
  COUNTRIES,
  type CountryCode,
  GB,
  isCountry,
  JP,
  NZ,
  type SourceId,
} from "./facts";

type Rate = { from?: string; amount: number; src: SourceId[] };
type Region = { id: string; name: string; rates: Rate[] };

const province = (id: string, name: string, amount: number): Region => ({
  id,
  name,
  rates: [{ amount, src: ["caWage"] }],
});

/** Official adult minimum wages. Without `from` the rate was in force when checked. */
const WAGES: Record<CountryCode, Rate[] | Region[]> = {
  AU: [{ from: "2026-07-01", amount: 26.44, src: ["auWage"] }],
  NZ: [{ from: "2026-04-01", amount: 23.95, src: ["nzWage"] }],
  CA: [
    province("AB", "Alberta", 15),
    province("BC", "British Columbia", 18.25),
    province("MB", "Manitoba", 16.4),
    province("NB", "New Brunswick", 15.9),
    province("NL", "Newfoundland and Labrador", 16.35),
    province("NT", "Northwest Territories", 17.2),
    province("NS", "Nova Scotia", 17),
    province("NU", "Nunavut", 20.17),
    province("ON", "Ontario", 17.95),
    province("PE", "Prince Edward Island", 17.3),
    province("QC", "Quebec", 16.6),
    province("SK", "Saskatchewan", 15.7),
    province("YT", "Yukon", 18.51),
  ],
  // The first region is the one shown before anything is chosen.
  GB: [
    {
      id: "21",
      name: "21+",
      rates: [{ from: "2026-04-01", amount: 12.71, src: ["ukWage"] }],
    },
    {
      id: "18-20",
      name: "18–20",
      rates: [{ from: "2026-04-01", amount: 10.85, src: ["ukWage"] }],
    },
  ],
  IE: [
    { from: "2026-01-01", amount: 14.15, src: ["ieWage"] },
    { from: "2027-01-01", amount: 14.94, src: ["ieWage2027"] },
  ],
  JP: [
    {
      id: "tokyo",
      name: "Tokyo",
      rates: [{ from: "2026-10-01", amount: 1280, src: ["jpWage"] }],
    },
    {
      id: "okinawa",
      name: "Okinawa",
      rates: [{ from: "2026-12-02", amount: 1086, src: ["jpWage"] }],
    },
  ],
};

export function regionsOf(country: CountryCode): Region[] {
  const wages = WAGES[country];
  return "id" in wages[0] ? (wages as Region[]) : [];
}

export function selectedRegion(country: CountryCode, id?: string) {
  const regions = regionsOf(country);
  return (
    regions.find((region) => region.id === id) ??
    (country === "GB" ? regions[0] : undefined)
  );
}

/** The minimum wage in force on `today` (yyyy-mm-dd), if one is confirmed. */
export function minimumWage(
  country: CountryCode,
  today: string,
  regionId?: string
): Rate | undefined {
  const regions = regionsOf(country);
  const rates = regions.length
    ? (selectedRegion(country, regionId)?.rates ?? [])
    : (WAGES[country] as Rate[]);
  return rates.filter((r) => !r.from || r.from <= today).at(-1);
}

export const COST_FIELDS = [
  "accommodation",
  "food",
  "transport",
  "other",
] as const;
export const ONE_OFF_FIELDS = ["visa", "flight", "insurance"] as const;

/** Official visa costs only; flights and insurance are never guessed. */
export function visaCost(country: CountryCode): number | undefined {
  return {
    AU: AU.visaFee,
    NZ: NZ.visaFee + NZ.levy,
    CA: CA.iecFee + CA.permitFee,
    GB: GB.visaFee + GB.surchargePerYear * GB.visaYears,
    IE: undefined,
    JP: JP.visaFee,
  }[country];
}

export const VISA_SOURCES: Record<CountryCode, SourceId[]> = {
  AU: ["auFirst"],
  NZ: ["nzCzech"],
  CA: ["caAbout", "caFees"],
  GB: ["ukOverview", "ukEligibility"],
  IE: [],
  JP: ["jpPrague"],
};

export const DEFAULTS = { country: "AU", weeks: 13, hours: 40 } as const;

const LIMITS = {
  weeks: 52,
  hours: 100,
  wage: 100_000,
  accommodation: 10_000_000,
  food: 10_000_000,
  transport: 10_000_000,
  other: 10_000_000,
  visa: 10_000_000,
  flight: 10_000_000,
  insurance: 10_000_000,
};
export type NumberKey = keyof typeof LIMITS;
export const limitOf = (key: NumberKey) => LIMITS[key];

/** "" is a field the reader emptied, which must not fall back to the prefill. */
export type Amount = number | "";

export type BudgetSearch = { country?: CountryCode; region?: string } & Partial<
  Record<NumberKey, Amount>
>;

/** The address can be typed or edited by anybody: keep only what makes sense. */
export function parseBudgetSearch(
  search: Record<string, unknown>
): BudgetSearch {
  const result: BudgetSearch = {};
  if (isCountry(search.country)) {
    result.country = search.country;
  }
  const country = result.country ?? DEFAULTS.country;
  if (regionsOf(country).some((r) => r.id === String(search.region))) {
    result.region = String(search.region);
  }
  for (const key of Object.keys(LIMITS) as NumberKey[]) {
    const value = search[key];
    if (
      value === "" ||
      (typeof value === "number" && value >= 0 && value <= LIMITS[key])
    ) {
      result[key] = value;
    }
  }
  return result;
}

export type BudgetInput = Record<NumberKey, number> & { country: CountryCode };

/** What the reader typed, completed with the prefills. */
export function fieldValues(
  search: BudgetSearch,
  today: string
): Record<NumberKey, Amount> {
  const country = search.country ?? DEFAULTS.country;
  const prefill: Partial<Record<NumberKey, number>> = {
    weeks: DEFAULTS.weeks,
    hours: DEFAULTS.hours,
    wage: minimumWage(country, today, search.region)?.amount,
    visa: visaCost(country),
  };
  return Object.fromEntries(
    (Object.keys(LIMITS) as NumberKey[]).map((key) => [
      key,
      search[key] ?? prefill[key] ?? "",
    ])
  ) as Record<NumberKey, Amount>;
}

export type Tax =
  | { kind: "estimate"; amount: number; rate: number; src: SourceId[] }
  | { kind: "beforeTax"; src?: SourceId };

const OFFICIAL_TAX_PAGE: Record<CountryCode, SourceId | undefined> = {
  AU: "auTax",
  NZ: "nzIrd",
  CA: undefined,
  GB: "ukTax",
  IE: "ieTax",
  JP: "jpTax",
};

type TaxRule = {
  /** Rates by slice of income; above the last `upTo` nothing is estimated. */
  bands: { upTo?: number; rate: number }[];
  maxWeeks?: number;
  /** Taken from every dollar on top of the tax. */
  levy?: number;
  src: SourceId[];
};

/**
 * Only countries whose rule for temporary workers was read on an official page:
 * Australia (working holiday makers, registered employer), New Zealand (the same
 * rates for everybody, with the right tax code) and Japan (non-residents, that
 * is a stay of under a year).
 */
const TAX_RULES: Partial<Record<CountryCode, TaxRule>> = {
  AU: {
    bands: [{ upTo: AU.taxThreshold, rate: AU.taxRate }],
    src: ["auTax"],
  },
  NZ: {
    bands: NZ.taxBands,
    levy: NZ.accLevy,
    src: ["nzRates", "nzAcc"],
  },
  JP: { bands: [{ rate: JP.taxRate }], maxWeeks: 51, src: ["jpTax"] },
};

export function estimateTax(
  country: CountryCode,
  gross: number,
  weeks: number
): Tax {
  const rule = TAX_RULES[country];
  const top = rule?.bands.at(-1)?.upTo ?? Number.POSITIVE_INFINITY;
  if (!rule || gross > top || weeks > (rule.maxWeeks ?? weeks)) {
    return { kind: "beforeTax", src: OFFICIAL_TAX_PAGE[country] };
  }
  let from = 0;
  let amount = gross * (rule.levy ?? 0);
  for (const { upTo = gross, rate } of rule.bands) {
    amount += Math.max(0, Math.min(gross, upTo) - from) * rate;
    from = upTo;
  }
  return { kind: "estimate", amount, rate: rule.bands[0].rate, src: rule.src };
}

export function calculate(input: BudgetInput) {
  const gross = input.wage * input.hours * input.weeks;
  const tax = estimateTax(input.country, gross, input.weeks);
  const living =
    COST_FIELDS.reduce((sum, key) => sum + input[key], 0) * input.weeks;
  const oneOff = ONE_OFF_FIELDS.reduce((sum, key) => sum + input[key], 0);
  const income = gross - (tax.kind === "estimate" ? tax.amount : 0);
  return { gross, tax, living, oneOff, left: income - living - oneOff };
}

export const currencyOf = (country: CountryCode) => COUNTRIES[country].currency;
