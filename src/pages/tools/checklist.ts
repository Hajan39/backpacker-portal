import { AU, CA, type CountryCode, GB, JP, NZ, type SourceId } from "./facts";
import { formatMoney } from "./format";

export const GROUPS = ["early", "middle", "last", "arrival"] as const;
export type Group = (typeof GROUPS)[number];

/** Days before departure at which the second and third group begin. */
export const MIDDLE_STARTS = 56;
export const LAST_STARTS = 14;

export type Item = {
  id: string;
  group: Group;
  /** Sentence: items.<id>, or items.<id>_<country> when it differs. */
  text: string;
  /** An official page, our guide ("guide", "scams"), or nothing to point to. */
  link?: SourceId | "guide" | "scams";
  params?: (locale?: string) => Record<string, string>;
};

const money = (amount: number, currency: string) => (locale?: string) => ({
  amount: formatMoney(amount, currency, locale),
});
const numbers =
  (values: Record<string, number>) =>
  (locale?: string): Record<string, string> =>
    Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        value.toLocaleString(locale),
      ])
    );

type Entry = Omit<Item, "id" | "group" | "text"> & { shared?: boolean };
type Definition = {
  id: string;
  group: Group;
  countries: Partial<Record<CountryCode, Entry>>;
};

const everywhere = (entry: Entry): Partial<Record<CountryCode, Entry>> => {
  const shared = { ...entry, shared: true };
  return {
    AU: shared,
    NZ: shared,
    CA: shared,
    GB: shared,
    IE: shared,
    JP: shared,
  };
};

const DEFINITIONS: Definition[] = [
  {
    id: "passport",
    group: "early",
    countries: {
      AU: { shared: true, link: "auFirst" },
      NZ: { shared: true, link: "nzCzech" },
      CA: { shared: true, link: "caEligibility" },
      GB: { shared: true, link: "ukEligibility" },
      IE: { shared: true, link: "ieWha" },
      JP: { shared: true, link: "jpPrague" },
    },
  },
  {
    id: "visa",
    group: "early",
    countries: {
      AU: {
        link: "auFirst",
        params: (locale) => ({
          ...money(AU.visaFee, "AUD")(locale),
          ...numbers({ min: AU.minAge, max: AU.maxAge })(locale),
        }),
      },
      NZ: {
        link: "nzCzech",
        params: (locale) => ({
          ...money(NZ.visaFee, "NZD")(locale),
          levy: formatMoney(NZ.levy, "NZD", locale),
          ...numbers({ min: NZ.minAge, max: NZ.maxAge })(locale),
        }),
      },
      CA: { link: "caAbout" },
      GB: {
        link: "ukEligibility",
        params: (locale) => ({
          ...money(GB.visaFee, "GBP")(locale),
          surcharge: formatMoney(GB.surchargePerYear, "GBP", locale),
        }),
      },
      IE: { link: "ieWha" },
      JP: {
        link: "jpPrague",
        params: numbers({ min: JP.minAge, max: JP.maxAge, quota: JP.quota }),
      },
    },
  },
  {
    id: "education",
    group: "early",
    countries: {
      AU: { link: "auFirst", params: numbers({ years: AU.studyYears }) },
    },
  },
  {
    id: "police",
    group: "early",
    countries: {
      AU: { link: "auFirst" },
      NZ: {
        link: "nzCzech",
        params: numbers({ months: NZ.certificateMonths }),
      },
    },
  },
  {
    id: "funds",
    group: "middle",
    countries: {
      AU: { link: "auFirst", params: money(AU.funds, "AUD") },
      NZ: { link: "nzCzech", params: money(NZ.funds, "NZD") },
      GB: {
        link: "ukEligibility",
        params: (locale) => ({
          ...money(GB.funds, "GBP")(locale),
          ...numbers({ days: GB.fundsDays })(locale),
        }),
      },
      IE: { link: "ieWha" },
      JP: {
        link: "jpPrague",
        params: (locale) => ({
          amount: formatMoney(JP.fundsWithFlight, JP.fundsCurrency, locale),
          without: formatMoney(JP.fundsWithoutFlight, JP.fundsCurrency, locale),
        }),
      },
    },
  },
  {
    id: "insurance",
    group: "middle",
    countries: {
      AU: { link: "auFirst" },
      NZ: { link: "nzCzech" },
      CA: { link: "caArrival" },
      GB: { link: "ukOverview" },
      IE: { link: "ieWha" },
      JP: { link: "jpPrague" },
    },
  },
  { id: "flight", group: "middle", countries: everywhere({ link: "guide" }) },
  // No confirmed official page yet, so no link.
  { id: "licence", group: "middle", countries: everywhere({}) },
  {
    id: "statement",
    group: "last",
    countries: {
      CA: {
        link: "caArrival",
        params: (locale) => ({
          ...money(CA.funds, "CAD")(locale),
          ...numbers({ months: CA.fundsMonths, weeks: CA.statementWeeks })(
            locale
          ),
        }),
      },
    },
  },
  {
    id: "documents",
    group: "last",
    countries: {
      CA: { link: "caArrival" },
      GB: { link: "ukShare" },
      JP: { link: "jpPrague", params: numbers({ months: JP.entryMonths }) },
    },
  },
  { id: "scams", group: "last", countries: everywhere({ link: "scams" }) },
  {
    id: "address",
    group: "arrival",
    countries: {
      IE: { link: "ieWha" },
      JP: { link: "jpArrival", params: numbers({ days: JP.addressDays }) },
    },
  },
  {
    id: "taxNumber",
    group: "arrival",
    countries: {
      AU: { link: "auTfn", params: numbers({ days: AU.tfnDays }) },
      NZ: { link: "nzIrd" },
      CA: { link: "caSin" },
      GB: { link: "ukNino", params: numbers({ weeks: GB.ninoWeeks }) },
      IE: { link: "iePps" },
      JP: { link: "jpArrival" },
    },
  },
  {
    id: "employer",
    group: "arrival",
    countries: {
      GB: { link: "ukShare", params: numbers({ days: GB.shareCodeDays }) },
      IE: { link: "ieTax" },
    },
  },
  { id: "bank", group: "arrival", countries: everywhere({ link: "guide" }) },
  { id: "phone", group: "arrival", countries: everywhere({ link: "guide" }) },
  {
    id: "super",
    group: "arrival",
    countries: { AU: { link: "guide" } },
  },
];

export function itemsFor(country: CountryCode): Item[] {
  return DEFINITIONS.flatMap(({ id, group, countries }) => {
    const entry = countries[country];
    if (!entry) {
      return [];
    }
    const { shared, ...rest } = entry;
    return [{ ...rest, id, group, text: shared ? id : `${id}_${country}` }];
  });
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar day written yyyy-mm-dd. */
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !DAY.test(value)) {
    return false;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The calendar days that bound each group for a departure date. */
export function groupDates(departure: string) {
  const middle = addDays(departure, -MIDDLE_STARTS);
  const last = addDays(departure, -LAST_STARTS);
  return {
    early: { to: middle },
    middle: { from: middle, to: last },
    last: { from: last, to: departure },
    arrival: { from: departure },
  } satisfies Record<Group, { from?: string; to?: string }>;
}

type Saved = { done: string[]; date: string };

const key = (country: CountryCode) => `checklist:${country}`;

/** Storage can be blocked, full or hold junk; the page works without it. */
export function loadSaved(country: CountryCode): Saved {
  try {
    const value = JSON.parse(localStorage.getItem(key(country)) ?? "null");
    return {
      done: Array.isArray(value?.done)
        ? value.done.filter((id: unknown) => typeof id === "string")
        : [],
      date: isDay(value?.date) ? value.date : "",
    };
  } catch {
    return { done: [], date: "" };
  }
}

export function store(name: string, value: string): void {
  try {
    localStorage.setItem(name, value);
  } catch {
    // The ticks last until the page is closed.
  }
}

export const saveSaved = (country: CountryCode, saved: Saved) =>
  store(key(country), JSON.stringify(saved));

const LAST_COUNTRY = "checklist:country";

export function lastCountry(): string | null {
  try {
    return localStorage.getItem(LAST_COUNTRY);
  } catch {
    return null;
  }
}

export const rememberCountry = (country: CountryCode) =>
  store(LAST_COUNTRY, country);
