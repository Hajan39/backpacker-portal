/**
 * Rules for a private vehicle sale, by region.
 *
 * A fact may be added only after its official government page has been opened
 * and read: `source` is that page and `checked` the day it was read. Sentences
 * live in public/locales/<lng>/carsale.json under `fact.<key>`; numbers and
 * names are passed as `params`, so they are never repeated in the translations.
 *
 * No region has facts yet: the official pages could not be opened when the pack
 * was written, so each region only links to the authority.
 */
export type Fact = {
  side: "seller" | "buyer";
  key: string;
  params?: Record<string, string | number>;
  source: string;
  /** YYYY-MM-DD */
  checked: string;
};

export type Authority = { name: string; url: string };

export type Region = {
  id: string;
  /** ISO 3166-1 code; the country name comes from the browser. */
  country: "AU" | "NZ" | "CA" | "GB" | "IE";
  /** State or province. A proper noun, the same in every language. */
  area?: string;
  authorities: Authority[];
  facts: Fact[];
};

const PPSR: Authority = {
  name: "Personal Property Securities Register (PPSR)",
  url: "https://www.ppsr.gov.au/",
};

const au = (id: string, area: string, name: string, url: string): Region => ({
  id,
  country: "AU",
  area,
  authorities: [{ name, url }, PPSR],
  facts: [],
});

const ca = (id: string, area: string, name: string, url: string): Region => ({
  id,
  country: "CA",
  area,
  authorities: [{ name, url }],
  facts: [],
});

export const REGIONS: Region[] = [
  au(
    "au-nsw",
    "New South Wales",
    "Service NSW",
    "https://www.service.nsw.gov.au/"
  ),
  au("au-vic", "Victoria", "VicRoads", "https://www.vicroads.vic.gov.au/"),
  au(
    "au-qld",
    "Queensland",
    "Queensland Government",
    "https://www.qld.gov.au/"
  ),
  au(
    "au-wa",
    "Western Australia",
    "Department of Transport WA",
    "https://www.transport.wa.gov.au/"
  ),
  au("au-sa", "South Australia", "SA.GOV.AU", "https://www.sa.gov.au/"),
  au(
    "au-tas",
    "Tasmania",
    "Transport Tasmania",
    "https://www.transport.tas.gov.au/"
  ),
  au(
    "au-act",
    "Australian Capital Territory",
    "Access Canberra",
    "https://www.accesscanberra.act.gov.au/"
  ),
  au(
    "au-nt",
    "Northern Territory",
    "Northern Territory Government",
    "https://nt.gov.au/"
  ),
  {
    id: "nz",
    country: "NZ",
    authorities: [
      {
        name: "NZ Transport Agency Waka Kotahi",
        url: "https://www.nzta.govt.nz/",
      },
    ],
    facts: [],
  },
  ca("ca-bc", "British Columbia", "ICBC", "https://www.icbc.com/"),
  ca("ca-ab", "Alberta", "Government of Alberta", "https://www.alberta.ca/"),
  ca("ca-on", "Ontario", "Government of Ontario", "https://www.ontario.ca/"),
  ca("ca-qc", "Québec", "SAAQ", "https://saaq.gouv.qc.ca/"),
  {
    id: "gb",
    country: "GB",
    authorities: [{ name: "GOV.UK", url: "https://www.gov.uk/" }],
    facts: [],
  },
  {
    id: "ie",
    country: "IE",
    authorities: [{ name: "gov.ie", url: "https://www.gov.ie/" }],
    facts: [],
  },
];
