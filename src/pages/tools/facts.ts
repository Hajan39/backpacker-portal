/**
 * Numbers and official pages behind the budget calculator and the checklist,
 * copied from api/_guides.ts (tool-facts.test.ts keeps the two in step) or read
 * on the day given as `checked`. Never add a
 * value here that was not read on the official page listed with it.
 */

export const CHECKED_ON = "2026-12-22";

export const COUNTRY_CODES = ["AU", "NZ", "CA", "GB", "IE", "JP"] as const;
export type CountryCode = (typeof COUNTRY_CODES)[number];

export const isCountry = (value: unknown): value is CountryCode =>
  COUNTRY_CODES.includes(value as CountryCode);

export const COUNTRIES: Record<
  CountryCode,
  { currency: string; guide: string }
> = {
  AU: { currency: "AUD", guide: "working-holiday-australia" },
  NZ: { currency: "NZD", guide: "working-holiday-new-zealand" },
  CA: { currency: "CAD", guide: "working-holiday-canada" },
  GB: { currency: "GBP", guide: "working-holiday-united-kingdom" },
  IE: { currency: "EUR", guide: "working-holiday-ireland" },
  JP: { currency: "JPY", guide: "working-holiday-japan" },
};

const AU_462 =
  "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462";
const CA_IEC =
  "https://www.canada.ca/en/immigration-refugees-citizenship/services/work-canada/iec";

export const SOURCES = {
  auFirst: {
    title: "Home Affairs: First Work and Holiday visa (subclass 462)",
    url: `${AU_462}/first-work-holiday-462`,
  },
  auWage: {
    title: "Fair Work Ombudsman: Minimum wages from 1 July 2026",
    url: "https://www.fairwork.gov.au/about-us/workplace-laws/annual-wage-review/annual-wage-review-2026",
  },
  auTax: {
    title: "ATO: Tax table for working holiday makers",
    url: "https://www.ato.gov.au/tax-rates-and-codes/schedule-15-tax-table-for-working-holiday-makers",
  },
  auTfn: {
    title: "ATO: Tax file number for temporary visitors",
    url: "https://www.ato.gov.au/individuals-and-families/tax-file-number/apply-for-a-tfn/foreign-passport-holders-permanent-migrants-and-temporary-visitors-tfn-application",
  },
  nzCzech: {
    title: "Immigration New Zealand: Czech Working Holiday Visa",
    url: "https://www.immigration.govt.nz/visas/czech-working-holiday-visa/",
  },
  nzWage: {
    title: "Employment New Zealand: Minimum wage rates",
    url: "https://www.employment.govt.nz/pay-and-hours/pay-and-wages/minimum-wage/minimum-wage-rates-and-types",
  },
  nzIrd: {
    title: "Inland Revenue: Coming to work or study in New Zealand",
    url: "https://www.ird.govt.nz/situations/work-or-study-in-new-zealand",
  },
  nzRates: {
    title: "Inland Revenue: Tax rates for individuals",
    url: "https://www.ird.govt.nz/income-tax/income-tax-for-individuals/tax-codes-and-tax-rates-for-individuals/tax-rates-for-individuals",
    checked: "2026-12-23",
  },
  nzAcc: {
    title: "Inland Revenue: ACC earners' levy rates",
    url: "https://www.ird.govt.nz/income-tax/income-tax-for-individuals/acc-clients-and-carers/acc-earners-levy-rates",
    checked: "2026-12-23",
  },
  caAbout: {
    title: "Canada.ca: IEC, about the program",
    url: `${CA_IEC}/about.html`,
  },
  caEligibility: {
    title: "Canada.ca: IEC, who can apply",
    url: `${CA_IEC}/eligibility.html`,
  },
  caFees: {
    title: "IRCC: Fee list",
    url: "https://ircc.canada.ca/english/information/fees/fees.asp",
  },
  caArrival: {
    title: "Canada.ca: IEC, prepare for arrival",
    url: `${CA_IEC}/prepare-arrival.html`,
  },
  caSin: {
    title: "Canada.ca: Social Insurance Number for temporary residents",
    url: "https://www.canada.ca/en/employment-social-development/services/sin/temporary-residents.html",
  },
  caWage: {
    title: "Government of Canada: General minimum wage rates",
    url: "https://minwage-salairemin.service.canada.ca/en/general.html",
  },
  ukOverview: {
    title: "GOV.UK: Youth Mobility Scheme visa",
    url: "https://www.gov.uk/youth-mobility",
  },
  ukEligibility: {
    title: "GOV.UK: Youth Mobility Scheme eligibility",
    url: "https://www.gov.uk/youth-mobility/eligibility",
  },
  ukShare: {
    title: "GOV.UK: View your eVisa and get a share code",
    url: "https://www.gov.uk/evisa/view-evisa-get-share-code-prove-immigration-status",
  },
  ukNino: {
    title: "GOV.UK: Apply for a National Insurance number",
    url: "https://www.gov.uk/apply-national-insurance-number",
  },
  ukWage: {
    title: "GOV.UK: National Minimum Wage rates",
    url: "https://www.gov.uk/national-minimum-wage-rates",
  },
  ukTax: {
    title: "GOV.UK: Income Tax rates and allowances",
    url: "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past",
  },
  ieWha: {
    title: "Citizens Information: Working holiday visas in Ireland",
    url: "https://www.citizensinformation.ie/en/moving-country/working-in-ireland/employment-permits/working-holiday-visa-in-Ireland/",
  },
  iePps: {
    title: "Citizens Information: Personal Public Service (PPS) number",
    url: "https://www.citizensinformation.ie/en/social-welfare/irish-social-welfare-system/personal-public-service-number/",
  },
  ieWage: {
    title: "Citizens Information: Minimum wage",
    url: "https://www.citizensinformation.ie/en/employment/employment-rights-and-conditions/pay-and-employment/minimum-wage/",
  },
  ieWage2027: {
    title: "gov.ie: National Minimum Wage increase on 1 January 2027",
    url: "https://www.gov.ie/en/department-of-enterprise-tourism-and-employment/publications/national-minimum-wage-increase-on-1-january/",
  },
  ieTax: {
    title: "Revenue: Emergency Tax rules",
    url: "https://www.revenue.ie/en/jobs-and-pensions/emergency-tax/emergency-tax-rules.aspx",
  },
  jpPrague: {
    title: "Embassy of Japan in the Czech Republic: working holiday (in Czech)",
    url: "https://www.cz.emb-japan.go.jp/cz/ryoji_working_holiday.html",
  },
  jpArrival: {
    title:
      "Immigration Services Agency of Japan: guidance for new foreign residents",
    url: "https://www.moj.go.jp/isa/support/guidance/index.html",
  },
  jpWage: {
    title:
      "Ministry of Health, Labour and Welfare: FY2026 regional minimum wages (in Japanese)",
    url: "https://www.mhlw.go.jp/stf/newpage_75950.html",
  },
  jpTax: {
    title:
      "National Tax Agency: Working-holiday visa and filing returns for refund",
    url: "https://www.nta.go.jp/english/taxes/individual/12020.htm",
  },
} as const;

export type SourceId = keyof typeof SOURCES;

/** When a page was read; those the guides use were all read on one day. */
export const checkedOn = (id: SourceId): string => {
  const source = SOURCES[id];
  return "checked" in source ? source.checked : CHECKED_ON;
};

/** Visa fees, funds and other figures the official pages state. */
export const AU = {
  visaFee: 840,
  funds: 5000,
  minAge: 18,
  maxAge: 30,
  studyYears: 2,
  casualWage: 33.05,
  tfnDays: 28,
  taxRate: 0.15,
  taxRateUnregistered: 0.3,
  taxThreshold: 45_000,
};
export const NZ = {
  visaFee: 770,
  levy: 100,
  funds: 4200,
  minAge: 18,
  maxAge: 35,
  certificateMonths: 6,
  /** Income tax by slice of a tax year's income, from 1 April 2025. */
  taxBands: [
    { upTo: 15_600, rate: 0.105 },
    { upTo: 53_500, rate: 0.175 },
    { upTo: 78_100, rate: 0.3 },
  ],
  /** ACC earners' levy, 1 April 2026 to 31 March 2027. */
  accLevy: 0.0175,
};
export const CA = {
  iecFee: 187.75,
  permitFee: 100,
  biometricsFee: 85,
  funds: 2500,
  fundsMonths: 3,
  statementWeeks: 1,
};
export const GB = {
  visaFee: 340,
  surchargePerYear: 776,
  visaYears: 2,
  funds: 2530,
  fundsDays: 28,
  ninoWeeks: 4,
  shareCodeDays: 90,
  nextWageFrom: "2027-04-01",
  nextWage: { "21": 13.21, "18-20": 11.27 },
};
export const JP = {
  visaFee: 0,
  fundsWithFlight: 45_000,
  fundsWithoutFlight: 75_000,
  fundsCurrency: "CZK",
  minAge: 18,
  maxAge: 30,
  quota: 400,
  entryMonths: 3,
  addressDays: 14,
  taxRate: 0.2042,
};
