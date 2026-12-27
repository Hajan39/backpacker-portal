/**
 * Content of the /guides section (rendered by api/guides.ts).
 *
 * Accuracy rules for editors:
 * - A block that states a fee, wage, age, duration, rate or phone number must
 *   list the official page(s) it was read on in `src`.
 * - If a number cannot be confirmed on an official page, do not write it.
 *   Describe the rule in words and link the page.
 * - After re-checking, update CHECKED_ON or the date of the guide (shown to readers, used as
 *   dateModified).
 * - After changing a text, change it in public/guide-texts too: the
 *   English text is the key there, and a test compares the figures. Until then
 *   readers get that text in English.
 *
 * Inline links use Markdown syntax: [label](https://... or /path).
 * This file has no imports so the sitemap script can load it directly.
 */

const SITE = "https://www.backpackerportal.com";

export const CHECKED_ON = "2026-12-22";

const AU_462 =
  "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462";
const UK = "https://www.gov.uk";
const CA_IEC =
  "https://www.canada.ca/en/immigration-refugees-citizenship/services/work-canada/iec";

export const SOURCES = {
  auFirst: {
    title: "Home Affairs: First Work and Holiday visa (subclass 462)",
    url: `${AU_462}/first-work-holiday-462`,
  },
  auCaps: {
    title: "Home Affairs: Status of country caps",
    url: "https://immi.homeaffairs.gov.au/what-we-do/whm-program/status-of-country-caps",
  },
  auSixMonths: {
    title: "Home Affairs: 6 month work limitation",
    url: `${AU_462}/6-month-work-limitation`,
  },
  auSecond: {
    title: "Home Affairs: Second Work and Holiday visa",
    url: `${AU_462}/second-work-holiday-462`,
  },
  auSpecified: {
    title: "Home Affairs: Specified subclass 462 work",
    url: `${AU_462}/specified-462-work`,
  },
  auRegistration: {
    title:
      "Home Affairs: Registration and invitation for second and third visas",
    url: "https://immi.homeaffairs.gov.au/what-we-do/whm-program/latest-news/new-registration-and-invitation-process-for-second-and-third-whms",
  },
  auWage: {
    title: "Fair Work Ombudsman: Minimum wages from 1 July 2026",
    url: "https://www.fairwork.gov.au/about-us/workplace-laws/annual-wage-review/annual-wage-review-2026",
  },
  auRights: {
    title: "Fair Work Ombudsman: Visa holders and migrant workers",
    url: "https://www.fairwork.gov.au/sites/default/files/migration/723/visa-holders-and-migrant-workers-workplace-rights-and-entitlements.pdf",
  },
  auTax: {
    title: "ATO: Tax table for working holiday makers",
    url: "https://www.ato.gov.au/tax-rates-and-codes/schedule-15-tax-table-for-working-holiday-makers",
  },
  auDasp: {
    title: "ATO: Departing Australia superannuation payment",
    url: "https://www.ato.gov.au/individuals-and-families/super-for-individuals-and-families/super/temporary-residents-and-superannuation/departing-australia-superannuation-payment-dasp",
  },
  auTfn: {
    title: "ATO: Tax file number for temporary visitors",
    url: "https://www.ato.gov.au/individuals-and-families/tax-file-number/apply-for-a-tfn/foreign-passport-holders-permanent-migrants-and-temporary-visitors-tfn-application",
  },
  auScam: {
    title: "Scamwatch: Jobs and employment scams",
    url: "https://www.scamwatch.gov.au/types-of-scams/jobs-employment/jobs-employment-scams",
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
  nzHelp: {
    title:
      "Employment New Zealand: Get help or report a breach or exploitation",
    url: "https://gethelp.employment.govt.nz/",
  },
  nzPremium: {
    title: "Immigration New Zealand: Charging for New Zealand jobs is illegal",
    url: "https://www.immigration.govt.nz/about-us/news-centre/important-employment-court-decision-overseas-payments-for-new-zealand-jobs-are-illegal/",
  },
  nzCalendar: {
    title: "Work and Income: Seasonal work calendar",
    url: "https://www.workandincome.govt.nz/work/find-jobs/where-to-look-for-jobs/seasonal-work-calendar.html",
  },
  nzPolice: {
    title: "New Zealand Police: Fraud, scams and cyber crime",
    url: "https://www.police.govt.nz/use-105/fraud-scam-cyber",
  },
  caEligibility: {
    title: "Canada.ca: IEC, who can apply",
    url: `${CA_IEC}/eligibility.html`,
  },
  caTreaty: {
    title: "Canada Treaty Information: youth mobility agreement text",
    url: "https://www.treaty-accord.gc.ca/text-texte.aspx?id=105080",
  },
  caAbout: {
    title: "Canada.ca: IEC, about the program",
    url: `${CA_IEC}/about.html`,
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
  caFederalWage: {
    title: "Canada.ca: Federal minimum wage from April 2026",
    url: "https://www.canada.ca/en/employment-social-development/news/2026/03/government-of-canada-raises-the-federal-minimum-wage.html",
  },
  caFraud: {
    title: "Canadian Anti-Fraud Centre: Fraud Prevention Month",
    url: "https://antifraudcentre-centreantifraude.ca/features-vedette/2025/03/uncovering-fight-combattez-depister-eng.htm",
  },
  ukOverview: {
    title: "GOV.UK: Youth Mobility Scheme visa",
    url: `${UK}/youth-mobility`,
  },
  ukEligibility: {
    title: "GOV.UK: Youth Mobility Scheme eligibility",
    url: `${UK}/youth-mobility/eligibility`,
  },
  ukShare: {
    title: "GOV.UK: View your eVisa and get a share code",
    url: `${UK}/evisa/view-evisa-get-share-code-prove-immigration-status`,
  },
  ukNino: {
    title: "GOV.UK: Apply for a National Insurance number",
    url: `${UK}/apply-national-insurance-number`,
  },
  ukWage: {
    title: "GOV.UK: National Minimum Wage rates",
    url: `${UK}/national-minimum-wage-rates`,
  },
  ukOffset: {
    title: "GOV.UK: Minimum wage rates for 2026",
    url: `${UK}/government/publications/minimum-wage-rates-for-2026`,
  },
  ukTax: {
    title: "GOV.UK: Income Tax rates and allowances",
    url: `${UK}/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past`,
  },
  ukRights: {
    title: "GOV.UK: Pay and work rights helpline",
    url: `${UK}/pay-and-work-rights`,
  },
  ukFraud: {
    title: "Report Fraud: Reporting a fraud",
    url: "https://www.reportfraud.police.uk/reporting-a-fraud/",
  },
  ieWha: {
    title: "Citizens Information: Working holiday visas in Ireland",
    url: "https://www.citizensinformation.ie/en/moving-country/working-in-ireland/employment-permits/working-holiday-visa-in-Ireland/",
  },
  ieAustralia: {
    title: "Embassy of Ireland, Australia: Working Holiday Authorisation",
    url: "https://www.ireland.ie/en/australia/canberra/services/visas/working-holiday-authorisations/",
  },
  ieNewZealand: {
    title: "Embassy of Ireland, New Zealand: Working Holiday Authorisation",
    url: "https://www.ireland.ie/en/new-zealand/wellington/services/visas/working-holiday-authorisation/",
  },
  ieEu: {
    title: "Citizens Information: Coming from the EU/EEA to work",
    url: "https://www.citizensinformation.ie/en/moving-country/working-in-ireland/migrant-workers/coming-from-eu-to-work/",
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
  ieRights: {
    title: "Workplace Relations Commission: Contact details",
    url: "https://www.workplacerelations.ie/en/contact_us/contact-details/",
  },
  ieFraud: {
    title: "An Garda Síochána: Fraud",
    url: "https://www.garda.ie/en/crime/fraud/",
  },
  jpProgramme: {
    title: "Ministry of Foreign Affairs of Japan: Working Holiday Programmes",
    url: "https://www.mofa.go.jp/j_info/visit/w_holiday/index.html",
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
  jpRights: {
    title: "MHLW: Counselling services and hotlines in foreign languages",
    url: "https://www.check-roudou.mhlw.go.jp/soudan/foreigner_eng.html",
  },
  jpPolice: {
    title: "Tokyo Metropolitan Police: information for visitors",
    url: "https://www.keishicho.metro.tokyo.lg.jp/multilingual/english/safe_society/victim_of_crime/ninpo.html",
  },
  nswBuy: {
    title: "NSW Government: Transferring registration when buying a vehicle",
    url: "https://www.nsw.gov.au/driving-boating-and-transport/driving-nsw/vehicle-registration/transferring-or-cancelling-registration/transferring-registration-when-buying-a-vehicle",
  },
  nswSell: {
    title: "NSW Government: Selling a used car",
    url: "https://www.nsw.gov.au/driving-boating-and-transport/buying-and-selling-vehicles/selling-a-used-car",
  },
  nswDuty: {
    title: "NSW Government: Stamp duty when buying a vehicle",
    url: "https://www.nsw.gov.au/driving-boating-and-transport/driving-nsw/vehicle-registration/fees-concessions-and-forms/stamp-duty-when-buying-a-vehicle",
  },
  nswInterstate: {
    title: "NSW Government: Interstate or overseas vehicles",
    url: "https://www.nsw.gov.au/driving-boating-and-transport/driving-nsw/vehicle-registration/how-to-register/registering-a-used-or-secondhand-vehicle/interstate-or-overseas-vehicles",
  },
  nswLicence: {
    title: "NSW Government: Visiting from overseas or interstate",
    url: "https://www.nsw.gov.au/driving-boating-and-transport/driving-nsw/driver-and-rider-licences/visiting-or-moving-to-nsw/visiting-from-overseas-or-interstate",
  },
  qldUsed: {
    title: "Queensland Government: Buying a used vehicle",
    url: "https://www.qld.gov.au/transport/buying/rules/used",
  },
  qldBuy: {
    title: "Queensland Government: Transfer registration as a buyer",
    url: "https://www.qld.gov.au/transport/registration/transfer/buyer-transfer",
  },
  qldSell: {
    title: "Queensland Government: Transfer registration as a seller",
    url: "https://www.qld.gov.au/transport/registration/transfer/seller-transfer",
  },
  qldSafety: {
    title: "Queensland Government: Safety certificates",
    url: "https://www.qld.gov.au/transport/registration/roadworthy",
  },
  qldDuty: {
    title: "Queensland Government: Vehicle registration duty rates",
    url: "https://www.qld.gov.au/transport/registration/fees/duty/rates",
  },
  qldInterstate: {
    title: "Queensland Government: Changing your registration",
    url: "https://www.qld.gov.au/transport/registration/transfer/interstate",
  },
  qldLicence: {
    title:
      "Queensland Government: Driving on an interstate or overseas licence",
    url: "https://www.qld.gov.au/transport/licensing/driver-licensing/overseas/driving",
  },
  waBuy: {
    title: "Transport WA: Buy a vehicle and transfer a vehicle licence",
    url: "https://www.transport.wa.gov.au/licensing/vehicle/buy-sell-transfer/buy",
  },
  waFee: {
    title: "Transport WA: Vehicle licence duty calculator",
    url: "https://www.transport.wa.gov.au/licensing/vehicle/duty-calculator",
  },
  waLicense: {
    title: "Transport WA: License a vehicle in Western Australia",
    url: "https://www.transport.wa.gov.au/licensing/vehicle/license-vehicle/western-australia",
  },
  waLicence: {
    title: "Transport WA: Overseas and interstate visitors",
    url: "https://www.transport.wa.gov.au/licensing/drivers-licence/visit-move-wa/visiting-overseas-interstate",
  },
  nzFreedom: {
    title: "Department of Conservation: Freedom camping",
    url: "https://www.doc.govt.nz/parks-and-recreation/places-to-stay/stay-at-a-campsite/freedom-camping/",
  },
  nzSelfContained: {
    title: "MBIE: What the freedom camping changes mean for campers",
    url: "https://www.mbie.govt.nz/dmsdocument/18066-freedom-camping-fact-sheet-freedom-campers",
  },
  nzWalk: {
    title: "New Zealand Police: Plan My Walk",
    url: "https://www.police.govt.nz/node/65002",
  },
  parkWellington: {
    title: "Wellington City Council: PayMyPark smartphone app",
    url: "https://wellington.govt.nz/parking-roads-and-transport/parking/city-street-parking/paymypark-smartphone-app",
  },
  parkChristchurch: {
    title: "Christchurch City Council: Parking meters and app",
    url: "https://ccc.govt.nz/transport/getting-around/parking/parkingmeters",
  },
  parkAuckland: {
    title: "Auckland Transport: Ways to pay for parking",
    url: "https://at.govt.nz/driving-and-parking/paying-for-parking",
  },
  parkBrisbane: {
    title: "Brisbane City Council: Parking meters and fees",
    url: "https://www.brisbane.qld.gov.au/transport-and-parking/parking/parking-meters-and-fees",
  },
  parkCairns: {
    title: "Cairns Regional Council: EasyPark app",
    url: "https://www.cairns.qld.gov.au/water-waste-roads/parking/easy-park-app",
  },
  parkGeelong: {
    title: "City of Greater Geelong: EasyPark app",
    url: "https://www.geelongcity.vic.gov.au/services/parking/easypark-app",
  },
  auFuel: {
    title: "ACCC: Fuel price monitoring",
    url: "https://www.accc.gov.au/consumers/petrol-and-fuel/fuel-price-monitoring-during-the-current-middle-eastern-conflict",
  },
  auEmergencyApp: {
    title: "Triple Zero: Emergency Plus app",
    url: "https://emergencyapp.triplezero.gov.au/",
  },
  nswHazards: {
    title: "NSW Rural Fire Service: Hazards Near Me NSW",
    url: "https://www.rfs.nsw.gov.au/news-and-media/stay-up-to-date/hazards-near-me-nsw",
  },
} as const;

export type SourceId = keyof typeof SOURCES;

export type Block =
  | { type: "p"; text: string; src?: SourceId[] }
  | { type: "ul" | "ol"; items: string[]; src?: SourceId[] }
  | { type: "table"; head: string[]; rows: string[][]; src?: SourceId[] };

export type Section = { id: string; heading: string; blocks: Block[] };

export type Faq = { q: string; a: string; src?: SourceId[] };

export type JobLink = { href: string; label: string };

export type Guide = {
  slug: string;
  title: string;
  description: string;
  summary: string;
  published: string;
  updated: string;
  answer: Block[];
  sections: Section[];
  faq: Faq[];
  jobs: JobLink[];
};

const p = (text: string, ...src: SourceId[]): Block => ({
  type: "p",
  text,
  src,
});
const ul = (items: string[], ...src: SourceId[]): Block => ({
  type: "ul",
  items,
  src,
});
const ol = (items: string[], ...src: SourceId[]): Block => ({
  type: "ol",
  items,
  src,
});
const table = (
  head: string[],
  rows: string[][],
  ...src: SourceId[]
): Block => ({ type: "table", head, rows, src });
const section = (id: string, heading: string, ...blocks: Block[]): Section => ({
  id,
  heading,
  blocks,
});
const faq = (q: string, a: string, ...src: SourceId[]): Faq => ({ q, a, src });

const SEASON_NOTE =
  "A rough planning guide, not an official calendar. Start dates move with the weather and differ by region, so confirm them with the employer.";

function countryJobs(
  slug: string,
  name: string,
  code: string,
  extra: JobLink[] = []
): JobLink[] {
  return [
    { href: `/jobs/in/${slug}`, label: `All travel jobs in ${name}` },
    {
      href: `/jobs/category/agriculture/in/${slug}`,
      label: `Farm jobs in ${name}`,
    },
    {
      href: `/jobs/category/hospitality/in/${slug}`,
      label: `Hospitality jobs in ${name}`,
    },
    {
      href: `/jobs/category/tourism/in/${slug}`,
      label: `Tourism jobs in ${name}`,
    },
    {
      href: `/marketplace/jobs?country=${code}&perks=accommodation`,
      label: "Jobs with accommodation",
    },
    {
      href: `/marketplace/jobs?country=${code}&perks=working_holiday`,
      label: "Jobs open to working holiday visas",
    },
    ...extra,
  ];
}

const FIRST_WEEK_SIM =
  "Get a local SIM or eSIM. Employers and banks usually want a local number. Compare coverage where you will actually work, not only in the city.";
const FIRST_WEEK_BANK =
  "Open a local bank account. Ask the bank which identity and address documents it accepts before you go in.";

const COMMON_SCAM_ITEMS = [
  "Any fee to get a job, a place on a farm, or a visa “sponsorship”.",
  "A job offer with no interview, a vague address and pay well above the local rate.",
  "A request to send money or your passport before you have seen a contract.",
  "Accommodation that must be paid up front and is tied to a job that has not been confirmed.",
];

const australia: Guide = {
  slug: "working-holiday-australia",
  title: "Working holiday in Australia: visa, pay and work rules",
  description:
    "Australia has two working holiday visas. Czech citizens use subclass 462. Age, fee, funds, work limits, tax and minimum wage, with official sources.",
  summary:
    "Australia's working holiday visas are subclass 417 and subclass 462; Czech citizens apply for the 462 Work and Holiday visa, which has an education requirement and a yearly cap for Czechia. The guide covers age, cost, funds, the employer time limit, specified work, tax and minimum wage, with official sources.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Czech citizens can apply, for the Work and Holiday visa (subclass 462).** You need to be 18 to 30, apply from outside Australia, and meet an education requirement. The first visa lasts 12 months. Czechia has an annual cap of 500 first visas, shown as open when checked.",
      "auFirst",
      "auCaps"
    ),
  ],
  sections: [
    section(
      "who",
      "Who can apply",
      p(
        "Australia runs two visas with similar rules. Which one you use depends on your passport: subclass 462 (Work and Holiday) or subclass 417 (Working Holiday). The official pages list the eligible passports for each. Czechia is under 462.",
        "auFirst",
        "auCaps"
      ),
      table(
        ["Requirement (first 462 visa)", "Rule"],
        [
          ["Age", "18 to 30 inclusive"],
          ["Where you apply", "Outside Australia, online"],
          ["Children", "No dependent children with you"],
          [
            "Education (Czech passport)",
            "A tertiary qualification, or 2 years of completed undergraduate study. Certificates I to IV and a senior secondary certificate do not count.",
          ],
          [
            "English",
            "A minimum level is required. See the official page for accepted evidence.",
          ],
        ],
        "auFirst"
      )
    ),
    section(
      "cost",
      "Cost and proof of funds",
      ul(
        [
          "Visa application charge: AUD 840. Health checks, police certificates and biometrics can cost extra.",
          "Money for your stay: usually about AUD 5,000, plus an onward ticket or enough money to buy one.",
        ],
        "auFirst"
      )
    ),
    section(
      "apply",
      "How to apply, step by step",
      ol(
        [
          "Check the current cap status for Czechia. The program year starts on 1 July.",
          "Collect your passport, proof of education, English evidence, bank statement and police certificates.",
          "Create an ImmiAccount and apply online while you are outside Australia.",
          "Do health examinations or biometrics if you are asked to.",
          "Wait for the grant before you book anything you cannot cancel.",
        ],
        "auFirst",
        "auCaps"
      )
    ),
    section(
      "limits",
      "Work limits and second year",
      p(
        "You can generally work up to 6 months with one employer. There are exemptions, including plant and animal cultivation, and you can ask for written permission to stay longer before the 6 months end.",
        "auSixMonths"
      ),
      p(
        "A second visa requires 3 months of specified work. Depending on the postcode, this covers tourism and hospitality, plant and animal cultivation, forestry, fishing and construction. Wine making and brewing do not count as cultivation.",
        "auSecond",
        "auSpecified"
      ),
      p(
        "**This changes on 1 March 2027:** specified work for a second visa rises from three months to four, and second and third visa applicants must register and be invited before applying.",
        "auRegistration"
      )
    ),
    section(
      "first-week",
      "First week checklist",
      ul(
        [
          "Apply online for a tax file number (TFN) once you are in Australia. It is free and can take up to 28 days to arrive by post.",
          FIRST_WEEK_BANK,
          "Choose or note your superannuation (pension) fund; your employer pays into it.",
          FIRST_WEEK_SIM,
        ],
        "auTfn"
      )
    ),
    section(
      "pay",
      "Minimum wage",
      p(
        "The National Minimum Wage is AUD 26.44 an hour before tax from 1 July 2026. Casual employees on the national minimum get at least AUD 33.05 an hour, which includes the casual loading. Many jobs are covered by an award with higher rates.",
        "auWage"
      )
    ),
    section(
      "tax",
      "Tax basics",
      ul(
        [
          "An employer registered for working holiday makers withholds 15% on the first AUD 45,000 you earn from them in the income year.",
          "An unregistered employer withholds 30% from the first dollar.",
          "Without a tax file number, 45% can be withheld.",
        ],
        "auTax"
      ),
      p(
        "When you leave, you can claim your super back. For working holiday makers this payment is taxed at 65%.",
        "auDasp"
      )
    ),
    section(
      "seasons",
      "When and where seasonal work happens",
      p(SEASON_NOTE),
      table(
        ["Months", "What usually picks up", "Where to look"],
        [
          [
            "December to February",
            "Summer fruit harvests, coastal tourism",
            "Southern states, beach towns",
          ],
          [
            "March to May",
            "Autumn harvests, grape and apple picking",
            "Wine and orchard regions",
          ],
          [
            "June to September",
            "Snow season; dry-season tourism and farm work in the north",
            "Alpine resorts, Northern Australia",
          ],
          [
            "October to November",
            "Pre-summer hiring, early fruit",
            "Regional towns, coast",
          ],
        ]
      )
    ),
    section(
      "jobs-typical",
      "Typical jobs",
      p(
        "Fruit and vegetable picking and packing, farm hand work, bar and café work, hostel and resort roles, construction labouring, and warehouse or event shifts."
      )
    ),
    section(
      "safety",
      "Scams and your rights",
      p(
        "Visa holders have the same workplace rights and minimum pay as other employees. The Fair Work Infoline is 13 13 94, and asking it about your pay or rights cannot get your visa cancelled.",
        "auRights"
      ),
      ul(COMMON_SCAM_ITEMS),
      p(
        "Never put your tax file number on a résumé. Report scams through [Scamwatch](https://www.scamwatch.gov.au/types-of-scams/jobs-employment/jobs-employment-scams).",
        "auScam"
      )
    ),
  ],
  faq: [
    faq(
      "Can Czech citizens get the Australian 417 visa?",
      "Czech citizens use subclass 462, the Work and Holiday visa, not 417.",
      "auFirst",
      "auCaps"
    ),
    faq(
      "Is a Czech school-leaving certificate (maturita) enough?",
      "The official page says a senior secondary certificate does not meet the education requirement. You need a tertiary qualification or 2 years of completed undergraduate study.",
      "auFirst"
    ),
    faq(
      "How long can I work for one employer?",
      "Generally up to 6 months, with exemptions such as plant and animal cultivation. Otherwise ask for permission before the period ends.",
      "auSixMonths"
    ),
  ],
  jobs: countryJobs("australia", "Australia", "AU"),
};

const newZealand: Guide = {
  slug: "working-holiday-new-zealand",
  title: "Working holiday in New Zealand: visa, pay and work rules",
  description:
    "The Czech Working Holiday Visa for New Zealand: age, fee, funds, places, work rules, minimum wage and tax number, with official sources.",
  summary:
    "New Zealand has a Czech Working Holiday Visa for Czech citizens. The guide covers who can apply, cost and proof of funds, the application steps, work and study limits, tax number, minimum wage, seasonal work and where to get help, with official sources.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Czech citizens can apply for the Czech Working Holiday Visa.** You need to be 18 to 35, have at least NZD 4,200 for living costs and full medical insurance. It allows a stay of up to 12 months, and there are 1,200 places a year. You do not need a job offer.",
      "nzCzech"
    ),
  ],
  sections: [
    section(
      "who",
      "Who can apply",
      p(
        "New Zealand has a separate working holiday scheme for each partner country, with its own age limit, places and conditions. Find yours on [Immigration New Zealand](https://www.immigration.govt.nz/). The figures on this page are for Czech citizens.",
        "nzCzech"
      ),
      table(
        ["Requirement", "Czech Working Holiday Visa"],
        [
          ["Age", "18 to 35"],
          ["Length of stay", "Up to 12 months"],
          ["Places per year", "1,200"],
          ["Insurance", "Full medical insurance for your whole stay"],
        ],
        "nzCzech"
      )
    ),
    section(
      "cost",
      "Cost and proof of funds",
      ul(
        [
          "Application fee: from NZD 770.",
          "International Visitor Levy: NZD 100 for many working holiday applicants. It is not refunded if you are declined.",
          "Funds: at least NZD 4,200 for living expenses. You may be asked to show it on arrival.",
          "You also need a plan to leave New Zealand at the end.",
        ],
        "nzCzech"
      )
    ),
    section(
      "apply",
      "How to apply, step by step",
      ol(
        [
          "Read the current visa page and check that places are available.",
          "Get your passport and police certificates ready. Certificates must be less than 6 months old.",
          "Apply online with Immigration New Zealand and pay the fee and levy.",
          "Arrange medical insurance for the length of your stay.",
          "Arrive within 12 months of the date the visa is issued.",
        ],
        "nzCzech"
      )
    ),
    section(
      "limits",
      "Work limits",
      p(
        "You can do temporary work for up to 12 months and study or train for up to 6 months in total. You cannot take a permanent job. If you complete 3 months of work in certain industries, you may be able to get 3 more months; check the current conditions.",
        "nzCzech"
      )
    ),
    section(
      "first-week",
      "First week checklist",
      ul(
        [
          "Get your IRD (tax) number. You can apply for it when you apply for the work visa.",
          "Give each employer a tax code declaration (IR330). Without an IRD number or tax code you are taxed at the highest rate.",
          FIRST_WEEK_BANK,
          FIRST_WEEK_SIM,
        ],
        "nzIrd"
      )
    ),
    section(
      "pay",
      "Minimum wage",
      p(
        "The adult minimum wage is NZD 23.95 an hour from 1 April 2026. Lower starting-out and training rates exist for some workers.",
        "nzWage"
      )
    ),
    section(
      "tax",
      "Tax basics",
      p(
        "Employers deduct tax from your pay (PAYE) according to your tax code. Each source of income needs its own declaration, so tell an employer if it is a second job. Check with [Inland Revenue](https://www.ird.govt.nz/situations/work-or-study-in-new-zealand) whether you are owed a refund or have tax to pay when you leave.",
        "nzIrd"
      )
    ),
    section(
      "seasons",
      "When and where seasonal work happens",
      p(
        "The official [seasonal work calendar](https://www.workandincome.govt.nz/work/find-jobs/where-to-look-for-jobs/seasonal-work-calendar.html) lists crops and regions month by month. Ski field and ski town work runs from June to September, including in Central Otago and the Central Plateau.",
        "nzCalendar"
      ),
      p(SEASON_NOTE),
      table(
        ["Months", "Examples", "Where to look"],
        [
          [
            "December to February",
            "Orchard thinning, summer fruit, tourism",
            "Bay of Plenty, Hawke's Bay, Central Otago",
          ],
          [
            "March to May",
            "Kiwifruit, apple and grape harvests",
            "Bay of Plenty, Hawke's Bay, Marlborough",
          ],
          [
            "June to September",
            "Ski season, vine and orchard pruning",
            "Queenstown, Wānaka, wine regions",
          ],
          [
            "October to November",
            "Vineyard and orchard spring work, tourism build-up",
            "Most horticulture regions",
          ],
        ]
      )
    ),
    section(
      "jobs-typical",
      "Typical jobs",
      p(
        "Picking, packing and pruning, dairy and farm work, hospitality, hostel work, ski field operations and tour support."
      )
    ),
    section(
      "safety",
      "Scams and your rights",
      p(
        "Charging someone a fee for a New Zealand job is illegal, wherever the payment is made. For pay problems or exploitation, contact Employment New Zealand on 0800 20 90 20 or use its [online help form](https://gethelp.employment.govt.nz/).",
        "nzPremium",
        "nzHelp"
      ),
      ul(COMMON_SCAM_ITEMS),
      p(
        "Report scams to [New Zealand Police](https://www.police.govt.nz/use-105/fraud-scam-cyber) (105) or [Netsafe](https://netsafe.org.nz/). If you have paid money, call your bank first.",
        "nzPolice"
      )
    ),
  ],
  faq: [
    faq(
      "Do I need a job offer before applying?",
      "No. The Czech Working Holiday Visa does not require one.",
      "nzCzech"
    ),
    faq(
      "What is the age limit for Czech citizens?",
      "You need to be 18 to 35.",
      "nzCzech"
    ),
    faq(
      "Can I take a permanent job?",
      "No. The visa is for temporary work.",
      "nzCzech"
    ),
  ],
  jobs: countryJobs("new-zealand", "New Zealand", "NZ"),
};

const canada: Guide = {
  slug: "working-holiday-canada",
  title: "Working holiday in Canada (IEC): visa, fees and pay",
  description:
    "International Experience Canada for Czech and other citizens: age, fees, funds, insurance, application steps and minimum wage by province.",
  summary:
    "Canada's working holiday is the Working Holiday category of International Experience Canada (IEC), which includes the Czech Republic. You create a profile, wait for an invitation and then apply for an open work permit. The guide covers age, fees, funds, insurance and minimum wage by province.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Czech citizens can apply, through the Working Holiday category of International Experience Canada (IEC).** The agreement covers ages 18 to 35 on the day you apply, for a stay of up to one year. You first join a pool and can apply only after an invitation.",
      "caEligibility",
      "caTreaty"
    ),
  ],
  sections: [
    section(
      "who",
      "Who can apply",
      p(
        "IEC is open to citizens of countries with a youth mobility agreement. Categories, age limits and how many times you can take part differ by country. Check yours on [Who can apply](https://www.canada.ca/en/immigration-refugees-citizenship/services/work-canada/iec/eligibility.html). For Czech citizens it lists Working Holiday, Young Professionals and International Co-op.",
        "caEligibility"
      )
    ),
    section(
      "cost",
      "Cost, funds and insurance",
      table(
        ["Item", "Amount"],
        [
          ["IEC fee", "CAN$187.75"],
          ["Open work permit holder fee (Working Holiday)", "CAN$100"],
          ["Biometrics, if required", "CAN$85"],
        ],
        "caAbout",
        "caFees"
      ),
      p(
        "Fees can change between seasons, so check the amount shown in your account before paying."
      ),
      p(
        "Bring proof of about CAN$2,500 to cover your first three months, on a bank statement or bank letter dated no more than a week before you leave. You need money for the flight home on top.",
        "caArrival"
      ),
      p(
        "You must have health insurance covering medical care, hospitalisation and repatriation for your whole stay. If the policy is shorter than the permit, your work permit can be shortened to match.",
        "caArrival"
      )
    ),
    section(
      "apply",
      "How to apply, step by step",
      ol(
        [
          "Create your IEC profile and enter the Working Holiday pool.",
          "Wait for an invitation to apply. Invitations are not guaranteed.",
          "Accept it, upload documents, pay the fees and submit before the deadline shown in your account.",
          "Give biometrics if asked.",
          "Receive your port of entry letter of introduction, then buy insurance for the full stay.",
          "Show the letter, funds and insurance at the border and check the dates on the work permit before you leave the desk.",
        ],
        "caAbout",
        "caArrival"
      )
    ),
    section(
      "limits",
      "Work limits",
      p(
        "The Working Holiday permit is an open work permit, so it is not tied to one employer. Read the conditions printed on your permit.",
        "caAbout"
      )
    ),
    section(
      "first-week",
      "First week checklist",
      ul(
        [
          "Apply for a Social Insurance Number (SIN). You can start work once you have applied. Temporary residents' numbers begin with 9 and expire with the permit.",
          FIRST_WEEK_BANK,
          "Ask how provincial health coverage works where you are. Keep your private insurance.",
          FIRST_WEEK_SIM,
        ],
        "caSin"
      )
    ),
    section(
      "pay",
      "Minimum wage by province",
      p(
        "Minimum wage is set by each province and territory. These are the general rates in force when checked:"
      ),
      table(
        ["Province or territory", "Per hour"],
        [
          ["Alberta", "CAN$15.00"],
          ["British Columbia", "CAN$18.25"],
          ["Manitoba", "CAN$16.40"],
          ["New Brunswick", "CAN$15.90"],
          ["Newfoundland and Labrador", "CAN$16.35"],
          ["Northwest Territories", "CAN$17.20"],
          ["Nova Scotia", "CAN$17.00"],
          ["Nunavut", "CAN$20.17"],
          ["Ontario", "CAN$17.95"],
          ["Prince Edward Island", "CAN$17.30"],
          ["Quebec", "CAN$16.60"],
          ["Saskatchewan", "CAN$15.70"],
          ["Yukon", "CAN$18.51"],
        ],
        "caWage"
      ),
      p(
        "Federally regulated employers pay at least CAN$18.15 from 1 April 2026, or the provincial rate if higher.",
        "caFederalWage"
      )
    ),
    section(
      "tax",
      "Tax basics",
      p(
        "Employers deduct income tax and contributions from each pay. File a Canadian tax return for the year; you may get part of the tax back. How you are taxed depends on your residency status for tax purposes."
      )
    ),
    section(
      "seasons",
      "When and where seasonal work happens",
      p(SEASON_NOTE),
      table(
        ["Months", "What usually picks up", "Where to look"],
        [
          [
            "December to March",
            "Ski season",
            "Mountain resorts in British Columbia, Alberta, Quebec",
          ],
          [
            "April to June",
            "Summer hiring, early farm work, tree planting",
            "National park towns, rural areas",
          ],
          [
            "July to August",
            "Peak tourism, berry and cherry harvests",
            "Parks, lake towns, Okanagan",
          ],
          [
            "September to November",
            "Apple and grape harvests, winter hiring",
            "Fruit and wine regions, ski towns",
          ],
        ]
      )
    ),
    section(
      "jobs-typical",
      "Typical jobs",
      p(
        "Lift operator, rental shop and hotel roles at ski resorts; servers, kitchen and bar staff; farm and orchard work; summer camp and tourism roles."
      )
    ),
    section(
      "safety",
      "Scams and your rights",
      p(
        "Your employment rights come from the province you work in (or federal rules for some industries). Contact that province's employment standards office about unpaid wages."
      ),
      ul(COMMON_SCAM_ITEMS),
      p(
        "Report fraud to the Canadian Anti-Fraud Centre on 1-888-495-8501.",
        "caFraud"
      )
    ),
  ],
  faq: [
    faq(
      "Is an IEC invitation guaranteed?",
      "No. You enter a pool and can apply only if you are invited.",
      "caAbout"
    ),
    faq(
      "How old can a Czech applicant be?",
      "18 to 35 inclusive on the date the application is submitted.",
      "caTreaty"
    ),
    faq(
      "How much money do I need to show?",
      "About CAN$2,500, plus money for your flight home.",
      "caArrival"
    ),
  ],
  jobs: countryJobs("canada", "Canada", "CA", [
    {
      href: "/marketplace/jobs?country=CA&perks=ski",
      label: "Ski season jobs",
    },
  ]),
};

const unitedKingdom: Guide = {
  slug: "working-holiday-united-kingdom",
  title: "UK Youth Mobility Scheme: who can apply, cost and rules",
  description:
    "The UK working holiday visa is the Youth Mobility Scheme. Czech citizens are not eligible. Countries, ages, fees, savings, minimum wage and tax.",
  summary:
    "The UK's working holiday route is the Youth Mobility Scheme visa, open only to listed nationalities; the Czech Republic is not on the list. The guide covers eligible countries, age limits, length of stay, fees and savings, work rules, National Insurance, minimum wage and tax.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Czech citizens cannot use the Youth Mobility Scheme: the Czech Republic is not on the eligible list.** If you hold a listed nationality, the visa lets you live and work in the UK for up to 24 months. It costs GBP 340 plus a health surcharge, and you need GBP 2,530 in savings.",
      "ukEligibility",
      "ukOverview"
    ),
    p(
      "Czech readers who want to work in the UK need another visa route. Start with GOV.UK's [visa checker](https://www.gov.uk/check-uk-visa)."
    ),
  ],
  sections: [
    section(
      "who",
      "Who can apply",
      table(
        ["Nationality or status", "Age"],
        [
          ["Australia, Canada, New Zealand, South Korea", "18 to 35"],
          ["Andorra, Iceland, Japan, Monaco, San Marino, Uruguay", "18 to 30"],
          [
            "Hong Kong and Taiwan",
            "18 to 30, after being selected in a ballot",
          ],
        ],
        "ukEligibility"
      ),
      p(
        "Some types of British nationality, such as British National (Overseas), also qualify. Other countries have separate schemes. The [eligibility page](https://www.gov.uk/youth-mobility/eligibility) is the official list.",
        "ukEligibility"
      )
    ),
    section(
      "cost",
      "Cost and proof of funds",
      ul(
        [
          "Application fee: GBP 340.",
          "Immigration health surcharge: usually GBP 776 for each year of the visa.",
          "Savings: at least GBP 2,530, held for at least 28 days in a row.",
        ],
        "ukOverview",
        "ukEligibility"
      )
    ),
    section(
      "apply",
      "How to apply, step by step",
      ol(
        [
          "Check that your nationality and age qualify, and whether a ballot applies.",
          "Put the savings in your account early enough to meet the holding period.",
          "Apply online on GOV.UK and pay the fee and surcharge.",
          "Prove your identity as instructed.",
          "After approval, set up access to your eVisa before you travel.",
        ],
        "ukOverview",
        "ukShare"
      )
    ),
    section(
      "limits",
      "Work limits",
      p(
        "You can work in most jobs, study, and be self-employed within limits. You cannot work as a professional sportsperson or get public funds. Only Australian, Canadian and New Zealand nationals can extend the visa.",
        "ukOverview"
      )
    ),
    section(
      "first-week",
      "First week checklist",
      ul(
        [
          "Get a share code from your eVisa to prove your right to work. A code lasts 90 days.",
          "Apply online for a National Insurance number once you are in the UK. It can take up to 4 weeks after you prove your identity.",
          FIRST_WEEK_BANK,
          FIRST_WEEK_SIM,
        ],
        "ukShare",
        "ukNino"
      )
    ),
    section(
      "pay",
      "Minimum wage",
      table(
        ["Age", "Per hour from April 2026", "Announced from April 2027"],
        [
          ["21 and over", "GBP 12.71", "GBP 13.21"],
          ["18 to 20", "GBP 10.85", "GBP 11.27"],
        ],
        "ukWage"
      ),
      p(
        "If your employer provides accommodation, only a limited daily amount of the charge can count towards minimum wage: GBP 11.10 a day in the 2026 rates.",
        "ukOffset"
      )
    ),
    section(
      "tax",
      "Tax basics",
      p(
        "Tax is taken from your pay through PAYE. For 2026 to 2027 the standard Personal Allowance is GBP 12,570, and in England, Wales and Northern Ireland the basic rate of 20% applies to the next GBP 37,700. Scotland has its own bands. National Insurance is deducted separately.",
        "ukTax"
      )
    ),
    section(
      "seasons",
      "When and where seasonal work happens",
      p(SEASON_NOTE),
      table(
        ["Months", "What usually picks up", "Where to look"],
        [
          [
            "November to December",
            "Christmas retail, events and hospitality",
            "Cities",
          ],
          [
            "January to March",
            "Quieter; hotels and pubs, some ski work in Scotland",
            "Cities, Highlands",
          ],
          [
            "April to June",
            "Farm season starts, tourism hiring",
            "Rural England and Scotland, coast",
          ],
          [
            "July to October",
            "Fruit harvests, festivals, peak tourism",
            "Farming regions, holiday areas",
          ],
        ]
      )
    ),
    section(
      "jobs-typical",
      "Typical jobs",
      p(
        "Bar and restaurant work, hotel and hostel roles (some with a room), events, retail, warehouse and farm work."
      )
    ),
    section(
      "safety",
      "Scams and your rights",
      p(
        "For pay and work rights, the Acas helpline is 0300 123 1100.",
        "ukRights"
      ),
      ul(COMMON_SCAM_ITEMS),
      p(
        "Report fraud in England, Wales and Northern Ireland to [Report Fraud](https://www.reportfraud.police.uk/reporting-a-fraud/) on 0300 123 2040. In Scotland, call Police Scotland on 101.",
        "ukFraud"
      )
    ),
  ],
  faq: [
    faq(
      "Can Czech citizens apply for the UK Youth Mobility Scheme?",
      "No. The Czech Republic is not on the list of eligible countries.",
      "ukEligibility"
    ),
    faq("How long does the visa last?", "Up to 24 months.", "ukOverview"),
    faq(
      "Can I extend it?",
      "Only if you are an Australian, Canadian or New Zealand national.",
      "ukOverview"
    ),
  ],
  jobs: countryJobs("united-kingdom", "the United Kingdom", "GB"),
};

const ireland: Guide = {
  slug: "working-holiday-ireland",
  title: "Working holiday in Ireland: who needs a visa, pay and tax",
  description:
    "Czech and other EU citizens can work in Ireland without a permit. Who needs a Working Holiday Authorisation, PPS number, minimum wage and tax.",
  summary:
    "Czech and other EU/EEA citizens need no working holiday visa or employment permit in Ireland. Citizens of certain other countries apply for a Working Holiday Authorisation, with rules that differ by nationality. The guide covers PPS number, emergency tax, minimum wage and help with problems.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Czech citizens do not need a working holiday visa for Ireland.** As EU citizens you can take up work without an employment permit. Get a PPS number and register your job for tax.",
      "ieEu"
    ),
  ],
  sections: [
    section(
      "who",
      "Who needs a Working Holiday Authorisation",
      p(
        "Ireland has working holiday agreements with Andorra, Argentina, Australia, Canada, Chile, Hong Kong, Japan, New Zealand, South Korea, Taiwan and the United States. EU, EEA and Swiss citizens do not need one. The current list is on [Citizens Information](https://www.citizensinformation.ie/en/moving-country/working-in-ireland/employment-permits/working-holiday-visa-in-Ireland/).",
        "ieWha",
        "ieEu"
      )
    ),
    section(
      "rules",
      "Age, length and money (non-EU applicants)",
      p(
        "Each agreement sets its own age limit, length, fee and funds. For example, the scheme for Australians is open at 18 to 35 and the one for New Zealanders at 18 to 30.",
        "ieAustralia",
        "ieNewZealand"
      ),
      p(
        "New Zealand applicants need NZD 2,500 plus a return ticket, or NZD 5,000 without one.",
        "ieNewZealand"
      ),
      p(
        "Fees and funds differ too much to summarise safely. Use the page of the Irish embassy that serves your nationality."
      )
    ),
    section(
      "apply",
      "How to apply, step by step",
      ol(
        [
          "EU citizens: no application. Travel with your passport or ID card, then apply for a PPS number.",
          "Everyone else: find the Irish embassy page for your nationality and check age, funds, insurance and fee.",
          "Send the application the way that page describes and wait for the authorisation before travelling.",
          "On arrival, follow the immigration registration instructions for non-EU nationals.",
        ],
        "ieEu",
        "ieWha"
      )
    ),
    section(
      "limits",
      "Work limits",
      p(
        "EU citizens have no working holiday time limit. Authorisation holders must follow the conditions of their own agreement, which can include a maximum time with one employer.",
        "ieEu",
        "ieWha"
      )
    ),
    section(
      "first-week",
      "First week checklist",
      ul(
        [
          "Apply for a Personal Public Service (PPS) number through MyWelfare. EU citizens use a passport or national ID card, plus proof of address and the reason you need it.",
          "Register for Revenue's myAccount and add your job.",
          FIRST_WEEK_BANK,
          FIRST_WEEK_SIM,
        ],
        "iePps",
        "ieTax"
      )
    ),
    section(
      "pay",
      "Minimum wage",
      p(
        "For workers aged 20 and over the minimum is EUR 14.15 an hour from 1 January 2026. It is set to rise to EUR 14.94 on 1 January 2027. Lower rates apply to younger workers.",
        "ieWage",
        "ieWage2027"
      )
    ),
    section(
      "tax",
      "Tax basics",
      p(
        "Until your employer has your PPS number, emergency tax applies at the higher rate of 40% with no tax credits. Registering your job in myAccount gets you off it, and overpaid tax can be refunded.",
        "ieTax"
      )
    ),
    section(
      "seasons",
      "When and where seasonal work happens",
      p(SEASON_NOTE),
      table(
        ["Months", "What usually picks up", "Where to look"],
        [
          ["March to May", "Tourism hiring starts", "Dublin, Galway, Kerry"],
          [
            "June to August",
            "Peak tourism, soft fruit picking",
            "West coast, tourist towns, farms",
          ],
          ["September to October", "Harvest work", "Rural counties"],
          [
            "November to February",
            "Christmas hospitality and retail; quieter after New Year",
            "Cities",
          ],
        ]
      ),
      p(
        "Ireland has no ski season to plan around. Accommodation can be hard to find, so sort it out before you accept a job."
      )
    ),
    section(
      "jobs-typical",
      "Typical jobs",
      p(
        "Bar, café, hotel and hostel work, tour and visitor attraction roles, retail, care and farm work."
      )
    ),
    section(
      "safety",
      "Scams and your rights",
      p(
        "The Workplace Relations Commission handles employment rights questions on (059) 917 8990.",
        "ieRights"
      ),
      ul(COMMON_SCAM_ITEMS),
      p(
        "Report fraud at your local Garda station and tell your bank straight away if you sent money.",
        "ieFraud"
      )
    ),
  ],
  faq: [
    faq(
      "Do Czech citizens need a work permit in Ireland?",
      "No. EU citizens can work without an employment permit.",
      "ieEu"
    ),
    faq(
      "Why is so much tax taken from my first pay?",
      "Probably emergency tax. Give your employer your PPS number and register the job in Revenue's myAccount.",
      "ieTax"
    ),
  ],
  jobs: countryJobs("ireland", "Ireland", "IE"),
};

const japan: Guide = {
  slug: "working-holiday-japan",
  title: "Working holiday in Japan: visa, rules, pay and tax",
  description:
    "Japan's working holiday visa for Czech citizens: age, quota, funds, how to apply in Prague, banned workplaces, minimum wage and tax.",
  summary:
    "Czech citizens can apply for a Japanese working holiday visa in person at the Japanese embassy in Prague, subject to a yearly quota. The guide covers age, funds, documents, banned types of work, arrival registration, minimum wage and the tax withheld from non-residents.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Czech citizens can apply.** You need to be 18 to 30, live in the Czech Republic and apply in person at the Japanese embassy in Prague. The visa is free, allows a stay of up to one year, and no more than 400 are issued to Czech citizens a year.",
      "jpPrague",
      "jpProgramme"
    ),
  ],
  sections: [
    section(
      "who",
      "Who can apply",
      p(
        "Japan has working holiday agreements with a list of countries and regions, each with its own quota and conditions. See the [official list](https://www.mofa.go.jp/j_info/visit/w_holiday/index.html).",
        "jpProgramme"
      ),
      ul(
        [
          "18 to 30 years old when you apply.",
          "A valid Czech passport and residence in the Czech Republic.",
          "No dependants travelling with you.",
          "You have not had a Japanese working holiday visa before.",
          "Medical insurance, and a return ticket or money to buy one.",
        ],
        "jpPrague",
        "jpProgramme"
      )
    ),
    section(
      "cost",
      "Cost and proof of funds",
      p(
        "There is no visa fee. The embassy page asks for about CZK 45,000 in funds if your flight is already booked, or about CZK 75,000 if not. Confirm the amount with the embassy, as the page has not necessarily been updated recently.",
        "jpPrague"
      )
    ),
    section(
      "apply",
      "How to apply, step by step",
      ol(
        [
          "Download the forms from the embassy page.",
          "Prepare passport, application form, photo, motivation letter, proof of funds and the other listed documents. Write the letter yourself: the embassy warns about letters written with AI.",
          "Hand the application in at the embassy in Prague. Post is not accepted.",
          "Allow about 5 working days; there is no express service.",
          "Enter Japan within 3 months of issue. The visa is single entry.",
        ],
        "jpPrague"
      )
    ),
    section(
      "limits",
      "Work limits",
      p(
        "Work is allowed to support your holiday. You must not work at bars, cabarets, nightclubs, gambling businesses or similar venues. Doing so breaks immigration law and can lead to deportation.",
        "jpProgramme"
      )
    ),
    section(
      "first-week",
      "First week checklist",
      ul(
        [
          "Register your address at the municipal office within 14 days of settling on it. Bring your residence card (or your passport if it says the card will be issued later).",
          "Ask at the municipal office about your My Number and health insurance.",
          FIRST_WEEK_BANK,
          FIRST_WEEK_SIM,
        ],
        "jpArrival"
      )
    ),
    section(
      "pay",
      "Minimum wage",
      p(
        "Each prefecture sets its own minimum. In the FY2026 decisions the weighted national average is JPY 1,177 an hour. Tokyo is JPY 1,280 from 1 October 2026 and Okinawa JPY 1,086 from 2 December 2026. Look up your prefecture in the official table.",
        "jpWage"
      )
    ),
    section(
      "tax",
      "Tax basics",
      p(
        "If you stay less than a year you are generally treated as a non-resident. Tax of 20.42% is withheld from your salary, and that usually settles it, with no refund through a tax return.",
        "jpTax"
      )
    ),
    section(
      "seasons",
      "When and where seasonal work happens",
      p(SEASON_NOTE),
      table(
        ["Months", "What usually picks up", "Where to look"],
        [
          ["December to March", "Ski season", "Hokkaido, Nagano, Niigata"],
          [
            "April to May",
            "Spring travel rush, tea and farm work",
            "Kyoto, Shizuoka, rural areas",
          ],
          [
            "June to September",
            "Summer resorts, highland farms, beaches",
            "Okinawa, Nagano, Hokkaido",
          ],
          [
            "October to November",
            "Harvests, autumn tourism",
            "Rural prefectures, Kyoto",
          ],
        ]
      )
    ),
    section(
      "jobs-typical",
      "Typical jobs",
      p(
        "Ski resort and hotel work (some with staff rooms), hostel and guesthouse roles, restaurant kitchens, farm work and language-related jobs. Some Japanese helps a great deal."
      )
    ),
    section(
      "safety",
      "Scams and your rights",
      p(
        "The health ministry's Labour Standards Advice Hotline answers in English on 0120-531-401. Check its opening hours before you call.",
        "jpRights"
      ),
      ul(COMMON_SCAM_ITEMS),
      p(
        "For suspected fraud that is not an emergency, the police consultation line is #9110.",
        "jpPolice"
      )
    ),
  ],
  faq: [
    faq(
      "Can Czech citizens get a working holiday visa for Japan?",
      "Yes, if aged 18 to 30 and resident in the Czech Republic, within a quota of 400 a year.",
      "jpPrague",
      "jpProgramme"
    ),
    faq(
      "Can I work in a bar?",
      "No. Bars, cabarets, nightclubs and similar venues are prohibited for working holiday visitors.",
      "jpProgramme"
    ),
  ],
  jobs: countryJobs("japan", "Japan", "JP", [
    {
      href: "/marketplace/jobs?country=JP&perks=ski",
      label: "Ski season jobs",
    },
  ]),
};

const GENERAL_COUNTRY_GUIDES = [
  "[Australia](/guides/working-holiday-australia)",
  "[New Zealand](/guides/working-holiday-new-zealand)",
  "[Canada](/guides/working-holiday-canada)",
  "[United Kingdom](/guides/working-holiday-united-kingdom)",
  "[Ireland](/guides/working-holiday-ireland)",
  "[Japan](/guides/working-holiday-japan)",
];

const firstJob: Guide = {
  slug: "first-seasonal-job",
  title: "How to get your first seasonal job without experience",
  description:
    "Find a first seasonal job: a one-page CV, where to look, what to ask before accepting, accommodation deductions and contract basics.",
  summary:
    "A practical guide to getting a first seasonal job without experience: check your right to work, write a short CV, apply early and directly, ask about pay, hours and housing before accepting, and get the terms in writing.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Apply early, apply to many employers, and make it easy to say yes:** state when you can start, how long you can stay, that you may legally work, and whether you need housing. Entry-level seasonal employers often value reliability and availability more than experience."
    ),
  ],
  sections: [
    section(
      "before",
      "Before you apply",
      ul([
        "Confirm your right to work in that country. Start with the guide for your destination.",
        "Pick the season first, then the town. Hiring often happens weeks or months before the work starts.",
        "Budget for a gap: travel, a deposit and the wait for your first pay.",
      ]),
      ul(GENERAL_COUNTRY_GUIDES)
    ),
    section(
      "cv",
      "A CV that works without experience",
      ul([
        "One page: name, phone, email, current town, visa status.",
        "Dates you are available, at the top.",
        "Anything that shows you turn up and work: school jobs, volunteering, sport, caring duties.",
        "Practical facts: languages, driving licence, any food or safety certificates.",
        "Two references with permission.",
        "Do not include passport, tax or bank numbers.",
      ])
    ),
    section(
      "find",
      "Where to find the work",
      ul([
        "[Job listings](/marketplace/jobs), filtered for no experience and accommodation.",
        "Careers pages of resorts, hostels, farms and hotels.",
        "In person, outside busy hours, once you are in town.",
        "Official seasonal job calendars and public employment services.",
      ]),
      p(
        "A short message works: who you are, the role, your dates, your visa status and one reason you would be useful."
      )
    ),
    section(
      "ask",
      "What to ask before accepting",
      ul([
        "What is the hourly or piece rate, and how often is pay day?",
        "How many hours a week are normal, and are any guaranteed?",
        "Am I an employee or a contractor?",
        "Is there a trial, how long is it, and is it paid?",
        "What does housing cost, what is included, and how is it paid?",
        "What equipment or transport do I pay for?",
        "Who is my legal employer: the business or a labour contractor?",
      ])
    ),
    section(
      "housing",
      "Accommodation deductions",
      p(
        "Staff housing can help or can eat most of your pay. Work out the weekly amount left after tax and rent at the lowest likely hours."
      ),
      p(
        "Deductions from wages are regulated, and the rules differ by country. Ask for the amount in writing, agree to it separately, and check the local labour authority's rules. Find out what happens to the room if the job ends."
      )
    ),
    section(
      "contract",
      "Contract basics",
      ul([
        "Get the terms in writing before you travel: employer name and address, role, pay, hours, start and end date, deductions, notice.",
        "Read the termination clause and any end-of-season bonus conditions.",
        "Keep your own record of hours worked, and keep your payslips.",
        "Piece rates depend on your speed and the crop. Ask what a new starter earns, and check how minimum pay applies.",
      ])
    ),
  ],
  faq: [
    faq(
      "Can I get seasonal work with no experience?",
      "Yes, many entry-level roles train on the job. Availability for the whole season helps most."
    ),
    faq(
      "Should I accept a job without anything in writing?",
      "Ask for written terms first. An email stating pay, hours, dates and deductions is far better than a phone promise."
    ),
  ],
  jobs: [
    {
      href: "/marketplace/jobs?perks=no_experience",
      label: "Jobs that need no experience",
    },
    { href: "/marketplace/jobs?perks=seasonal", label: "Seasonal jobs" },
    {
      href: "/marketplace/jobs?perks=accommodation",
      label: "Jobs with accommodation",
    },
    {
      href: "/marketplace/jobs?perks=immediate_start",
      label: "Jobs with an immediate start",
    },
    { href: "/jobs/category/hospitality", label: "Hospitality jobs" },
    { href: "/jobs/category/agriculture", label: "Farm jobs" },
  ],
};

const scams: Guide = {
  slug: "avoid-job-scams",
  title: "Job scams abroad: red flags and where to report them",
  description:
    "How to spot fake seasonal and working holiday job offers, what an employer may reasonably ask for, and official places to report a scam.",
  summary:
    "Red flags for fake job and accommodation offers aimed at travellers, what information a genuine employer asks for and when, what to do if you have paid, and official reporting contacts in Australia, New Zealand, Canada, the UK, Ireland and Japan.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Do not pay to get a job.** If an offer asks for money, gift cards or crypto, or wants documents before you can verify the employer, stop. If you have already paid, call your bank at once, then report it."
    ),
  ],
  sections: [
    section(
      "flags",
      "Red flags",
      ul([
        ...COMMON_SCAM_ITEMS,
        "Contact moves quickly to a private messaging app and you are pushed to decide today.",
        "The email domain or phone number does not match the business's own website.",
        "You are asked to receive or forward money, or to buy stock or “tasks” with your own funds.",
      ])
    ),
    section(
      "ask",
      "What an employer may reasonably ask, and when",
      table(
        ["Request", "When it is normal", "Be careful if"],
        [
          [
            "CV, availability, references",
            "When you apply",
            "They ask for money to process them",
          ],
          [
            "Proof of right to work",
            "Before you start, through the official check where one exists",
            "They want to keep your passport",
          ],
          [
            "Tax number and bank details",
            "Once you are hired",
            "Asked for in an advert or first message",
          ],
          [
            "Passwords, one-time codes, bank card",
            "Never",
            "Any request at all",
          ],
        ]
      ),
      p(
        "In Australia, Scamwatch advises giving your tax file number only after you have started the job. In Ireland, an employer should ask for your PPS number only when you are actually taking up the job.",
        "auScam",
        "iePps"
      )
    ),
    section(
      "check",
      "How to check an offer",
      ol([
        "Find the business in the official company register and on a map.",
        "Call it on a number you found yourself, not one from the message.",
        "Ask for written terms and the legal employer's name.",
        "Ask someone who has worked there, or a hostel in town.",
      ])
    ),
    section(
      "report",
      "Where to report",
      table(
        ["Country", "Scams and fraud", "Pay and work problems"],
        [
          [
            "Australia",
            "[Scamwatch](https://www.scamwatch.gov.au/types-of-scams/jobs-employment/jobs-employment-scams)",
            "Fair Work Infoline 13 13 94",
          ],
          [
            "New Zealand",
            "[Police](https://www.police.govt.nz/use-105/fraud-scam-cyber) 105, [Netsafe](https://netsafe.org.nz/)",
            "[Employment NZ](https://gethelp.employment.govt.nz/) 0800 20 90 20",
          ],
          [
            "Canada",
            "[Canadian Anti-Fraud Centre](https://antifraudcentre-centreantifraude.ca/) 1-888-495-8501",
            "Provincial employment standards office",
          ],
          [
            "United Kingdom",
            "[Report Fraud](https://www.reportfraud.police.uk/reporting-a-fraud/) 0300 123 2040; Scotland: 101",
            "[Acas](https://www.gov.uk/pay-and-work-rights) 0300 123 1100",
          ],
          [
            "Ireland",
            "[Garda](https://www.garda.ie/en/crime/fraud/)",
            "[WRC](https://www.workplacerelations.ie/en/contact_us/contact-details/) (059) 917 8990",
          ],
          [
            "Japan",
            "[Police](https://www.keishicho.metro.tokyo.lg.jp/multilingual/english/safe_society/victim_of_crime/ninpo.html) #9110",
            "[Labour hotline](https://www.check-roudou.mhlw.go.jp/soudan/foreigner_eng.html) 0120-531-401",
          ],
        ],
        "auScam",
        "auRights",
        "nzPolice",
        "nzHelp",
        "caFraud",
        "ukFraud",
        "ukRights",
        "ieFraud",
        "ieRights",
        "jpPolice",
        "jpRights"
      ),
      p(
        "Keep the advert, messages, account numbers and receipts. In an emergency, call the local emergency number."
      )
    ),
  ],
  faq: [
    faq(
      "Is it ever normal to pay for a job?",
      "Treat any fee for a job as a warning. In New Zealand, charging for a job is illegal.",
      "nzPremium"
    ),
    faq(
      "I already sent money. What now?",
      "Call your bank immediately and ask for a recall, change any passwords you shared, and report it to the police or fraud service."
    ),
  ],
  jobs: [
    { href: "/marketplace/jobs", label: "Browse all jobs" },
    {
      href: "/marketplace/jobs?perks=accommodation",
      label: "Jobs with accommodation",
    },
    { href: "/jobs/in/australia", label: "Jobs in Australia" },
    { href: "/jobs/in/new-zealand", label: "Jobs in New Zealand" },
    { href: "/jobs/in/canada", label: "Jobs in Canada" },
  ],
};

const ski: Guide = {
  slug: "ski-season-jobs",
  title: "Ski season jobs: when resorts hire and what to check",
  description:
    "When to apply for ski season work in the northern and southern hemisphere, typical roles, and what to check in staff housing.",
  summary:
    "When ski resorts typically hire in the northern and southern hemisphere, the common entry-level and qualified roles, visa points to sort out first, and a checklist for staff housing.",
  published: CHECKED_ON,
  updated: CHECKED_ON,
  answer: [
    p(
      "**Apply several months before the snow.** As a rule of thumb, look from late northern summer for a December start, and from late southern summer and autumn for a June start. Each resort sets its own dates, and late openings come up when people drop out."
    ),
  ],
  sections: [
    section(
      "when",
      "When resorts hire",
      p(SEASON_NOTE),
      table(
        [
          "Hemisphere",
          "Typical applications",
          "Typical season",
          "Countries to look at",
        ],
        [
          [
            "Northern",
            "August to November",
            "December to April",
            "Canada, Japan, Europe",
          ],
          [
            "Southern",
            "February to May",
            "June to September",
            "New Zealand, Australia",
          ],
        ]
      ),
      p(
        "In New Zealand, official seasonal listings put ski field and ski town work between June and September.",
        "nzCalendar"
      )
    ),
    section(
      "roles",
      "Typical roles",
      ul([
        "Often open to beginners: lift operator, ticket office, rental shop, kitchen, café and bar, housekeeping, snow clearing.",
        "Usually need certificates or experience: ski or snowboard instructor, ski patrol, snow groomer operator, chef, childcare.",
      ])
    ),
    section(
      "visa",
      "Visa first",
      p(
        "Resorts generally cannot solve your right to work for you. Check the rules before you apply."
      ),
      ul(GENERAL_COUNTRY_GUIDES)
    ),
    section(
      "housing",
      "What to check in staff housing",
      ul([
        "Weekly cost, deposit, and whether it is taken from pay.",
        "Private or shared room, and how many people per bathroom and kitchen.",
        "Heating, electricity and internet: included or extra.",
        "Distance to work, and transport on early or late shifts.",
        "What happens if the season opens late, closes early, or your job ends.",
        "Working smoke alarms and a clear way out.",
        "Photograph the room on arrival and keep the deposit receipt.",
      ])
    ),
    section(
      "money",
      "Before you sign",
      p(
        "Ask about guaranteed hours, what happens in a poor snow week, whether a lift pass is included, what uniform and equipment cost, and the conditions of any end-of-season bonus."
      )
    ),
  ],
  faq: [
    faq(
      "Can I work a ski season without experience?",
      "Yes, in roles such as lift operations, rentals, kitchens and housekeeping."
    ),
    faq(
      "Is staff accommodation guaranteed?",
      "No. Ask before accepting, because housing near resorts can be scarce."
    ),
  ],
  jobs: [
    { href: "/marketplace/jobs?perks=ski", label: "Ski season jobs" },
    {
      href: "/marketplace/jobs?country=CA&perks=ski",
      label: "Ski jobs in Canada",
    },
    {
      href: "/marketplace/jobs?country=NZ&perks=ski",
      label: "Ski jobs in New Zealand",
    },
    { href: "/jobs/category/tourism/in/japan", label: "Tourism jobs in Japan" },
    { href: "/jobs/in/new-zealand", label: "Jobs in New Zealand" },
    { href: "/jobs/in/canada", label: "Jobs in Canada" },
  ],
};

/** The day the pages about vehicles were read. */
const VEHICLES_CHECKED_ON = "2026-12-25";

const buyingCar: Guide = {
  slug: "buying-a-car-in-australia",
  title: "Buying a used car or campervan in Australia as a traveller",
  description:
    "How to buy and sell a used car or campervan in New South Wales, Queensland and Western Australia: checks, registration transfer, duty and licences.",
  summary:
    "Rules for buying a used car or campervan in Australia as a traveller. Every state has its own; the guide covers New South Wales, Queensland and Western Australia: the PPSR check, who transfers the registration and by when, safety certificates, duty, cars registered in another state and driving on an overseas licence.",
  published: VEHICLES_CHECKED_ON,
  updated: VEHICLES_CHECKED_ON,
  answer: [
    p(
      "**Search the PPSR before you pay, then transfer the registration into your name within 14 days.** The 14 days apply to buyers in New South Wales, Queensland and Western Australia. What the seller must give you differs by state, so start with the state where the car is registered.",
      "qldUsed",
      "nswBuy",
      "qldBuy",
      "waBuy"
    ),
  ],
  sections: [
    section(
      "check",
      "Before you pay",
      p(
        "A search of the Personal Property Securities Register (PPSR) costs AUD 2 per vehicle. It may show whether the car was written off or stolen, or whether money is still owed on it. Search the vehicle yourself on [the official register](https://www.ppsr.gov.au); do not rely on a screenshot from the seller.",
        "qldUsed"
      ),
      ul([
        "Compare the vehicle identification number on the car with the one in the papers and in the search.",
        "Check that the name on the registration matches the seller's identity document.",
        "Drive it from a cold start. Try all gears, the brakes and the air conditioning.",
        "Pay a mechanic to look at an older car or van. Sleep one night in a campervan if the seller lets you.",
        "Never send a deposit for a vehicle you have not seen.",
      ])
    ),
    section(
      "transfer",
      "Transferring the registration",
      table(
        ["State", "Buyer", "Seller"],
        [
          [
            "New South Wales",
            "Transfer within 14 days of purchase, or pay a late fee. Bring proof of identity to a service centre.",
            "Lodge a notice of disposal within 14 days of the sale.",
          ],
          [
            "Queensland",
            "Transfer within 14 days. You need a Queensland licence or a customer reference number (CRN).",
            "Give the buyer a current safety certificate. The buyer pays the fees and the duty.",
          ],
          [
            "Western Australia",
            "Notify the department within 14 days. Without a WA licence, add certified copies of your identification.",
            "Send the seller's copy of the form within 7 days and give the buyer's copy to the buyer.",
          ],
        ],
        "nswBuy",
        "nswSell",
        "qldBuy",
        "qldSell",
        "waBuy"
      ),
      p(
        "Do your part as a seller even if the buyer promises to handle it. In New South Wales the notice of disposal takes your name off the registration, so that you are not responsible for the new driver's tolls and fines.",
        "nswSell"
      )
    ),
    section(
      "safety",
      "Safety certificate in Queensland",
      p(
        "The seller must hand over a current safety certificate, and may be fined over AUD 700 for not having one. From a private seller it is valid for 2 months or 2,000 km from the date of issue, whichever comes first. It can be used for one transfer only.",
        "qldSafety",
        "qldSell"
      )
    ),
    section(
      "costs",
      "Duty and fees",
      ul(
        [
          "New South Wales: stamp duty is worked out from the market value or the price you paid, whichever is higher.",
          "Queensland: for a vehicle up to AUD 100,000, duty is AUD 3 per AUD 100 for 1 to 4 cylinders, AUD 3.50 for 5 or 6 and AUD 4 for 7 or more.",
          "Western Australia: a transfer fee of AUD 20.50, plus vehicle licence duty.",
        ],
        "nswDuty",
        "qldDuty",
        "waFee"
      )
    ),
    section(
      "interstate",
      "A car registered in another state",
      p(
        "Travellers often sell a car far from the state where it is registered. Ask about this first, because it can cost you an inspection and a new registration."
      ),
      ul(
        [
          "New South Wales: a car kept or garaged there needs NSW registration. A visitor's car that is in the state temporarily can keep its interstate registration.",
          "Queensland: a car kept there must be registered within 14 days. Duty is not charged again if it was paid when the car was registered in the other state.",
          "Western Australia: a car licensed in another state must be inspected at an Authorised Inspection Station before it can be licensed.",
        ],
        "nswInterstate",
        "qldInterstate",
        "waLicense"
      )
    ),
    section(
      "insurance",
      "Insurance",
      p(
        "In New South Wales the compulsory third party (CTP) insurance moves to you with the registration. In Western Australia owners pay Motor Injury Insurance with the vehicle licence. Damage to cars and other property is a separate policy; ask an insurer what it covers and whether it accepts drivers on a temporary visa.",
        "nswBuy",
        "waLicense"
      )
    ),
    section(
      "licence",
      "Driving on your own licence",
      ul(
        [
          "New South Wales: an overseas licence is accepted for the first 3 or 6 months, depending on your situation. Carry an English translation or an International Driving Permit if it is not in English.",
          "Queensland: the 3 month limit is for citizens and holders of a resident visa, which does not include temporary visas. Carry a recognised English translation.",
          "Western Australia: somebody studying or working there temporarily counts as a visitor. A licence that is not in English needs a certified translation.",
        ],
        "nswLicence",
        "qldLicence",
        "waLicence"
      )
    ),
    section(
      "selling",
      "Selling before you fly home",
      ul([
        "Put the advert up several weeks before you leave. A buyer who knows your flight date will bargain harder.",
        "Say in the advert which state the car is registered in and how long the registration runs.",
        "Take photos of the papers, the tyres and any damage, but cover your address and document numbers.",
        "Keep a signed receipt with the date, the price, the mileage and both names.",
      ]),
      p(
        "[Browse vehicles from other travellers](/marketplace/listings) or [write an advert](/me/listings/create). There is also [a checklist and a sale contract to print](/tools/car-sale)."
      )
    ),
    section(
      "other-states",
      "Other states and territories",
      p(
        "Victoria, South Australia, Tasmania, the Northern Territory and the ACT have rules of their own. We have not checked them, so read the website of the state's transport authority before you buy."
      )
    ),
  ],
  faq: [
    faq(
      "Can I buy a car in Australia on a working holiday visa?",
      "The state pages we read ask for proof of identity and set no visa condition for the transfer. Take your passport and proof of your address, and ask the service centre what else it accepts.",
      "nswBuy",
      "waBuy"
    ),
    faq(
      "Who pays for the transfer?",
      "In Queensland the buyer pays the fees and the duty, and the seller pays nothing for the transfer. Elsewhere agree on it before you hand over money.",
      "qldSell"
    ),
  ],
  jobs: [
    { href: "/jobs/in/australia", label: "All travel jobs in Australia" },
    {
      href: "/jobs/category/agriculture/in/australia",
      label: "Farm jobs in Australia",
    },
  ],
};

const APPS_CHECKED_ON = "2026-12-27";
const BOTH_COUNTRIES = "Australia and New Zealand";

const apps: Guide = {
  slug: "road-trip-apps-australia-new-zealand",
  title: "Useful apps for a road trip in Australia and New Zealand",
  description:
    "Apps for finding a campsite, paying for parking, comparing fuel prices and getting help on a road trip in Australia and New Zealand.",
  summary:
    "Which apps to use on a road trip in Australia and New Zealand: campsites (CamperMate, WikiCamps, Park4Night), parking by city, fuel prices by state, emergencies, hiking, offline maps and shared costs.",
  published: APPS_CHECKED_ON,
  updated: APPS_CHECKED_ON,
  answer: [
    p(
      "**Before you drive off, install an app for campsites and one for fuel prices. In Australia add Emergency Plus.** Parking apps differ from city to city, so wait until you know where you will stop. Nobody pays us for the links here."
    ),
  ],
  sections: [
    section(
      "campsites",
      "Where to sleep",
      table(
        ["App", "Where it works", "What it is good for"],
        [
          [
            "CamperMate",
            BOTH_COUNTRIES,
            "Campsites, holiday parks and places for freedom camping, also toilets and drinking water.",
          ],
          [
            "[WikiCamps](https://www.wikicamps.com.au/)",
            "Australia and New Zealand, each with its own app",
            "Works without a signal. You pay for it once.",
          ],
          [
            "[Park4Night](https://park4night.com/en)",
            "Many countries, best known in Europe",
            "Places added by drivers, with photos and reviews. Use without a signal is a paid extra.",
          ],
          [
            "Rankers Camping NZ",
            "New Zealand",
            "Reviews, for a second opinion before you drive there.",
          ],
        ]
      ),
      p(
        "An app shows where others have slept, not where you are allowed to. In New Zealand a vehicle counts as self-contained only with a green warrant, and its toilet has to be fixed in place. Some areas ban camping even then, so read the signs and [the rules of the Department of Conservation](https://www.doc.govt.nz/parks-and-recreation/places-to-stay/stay-at-a-campsite/freedom-camping/).",
        "nzFreedom",
        "nzSelfContained"
      )
    ),
    section(
      "parking",
      "Paying for parking",
      table(
        ["City", "App"],
        [
          ["Auckland", "AC Parking, formerly AT Park"],
          ["Wellington", "PayMyPark"],
          ["Christchurch", "PayMyPark"],
          ["Brisbane", "CellOPark, PayStay"],
          ["Cairns", "EasyPark"],
          ["Geelong", "EasyPark"],
        ],
        "parkAuckland",
        "parkWellington",
        "parkChristchurch",
        "parkBrisbane",
        "parkCairns",
        "parkGeelong"
      ),
      p(
        "Elsewhere the sign at the parking place tells you which app to use. Install it only from the official app store. Wellington warns of text messages that pretend to come from PayMyPark, and the app adds a small fee to the price.",
        "parkWellington"
      )
    ),
    section(
      "fuel",
      "Fuel prices",
      p(
        "In New Zealand people use Gaspy. Drivers report the prices themselves, so some of them are wrong. In Australia it depends on the state:"
      ),
      table(
        ["State", "Where to look"],
        [
          ["New South Wales", "FuelCheck, app and website"],
          ["Australian Capital Territory", "FuelCheck, website"],
          ["Victoria", "Service Victoria, app"],
          ["Queensland", "Private apps such as PetrolSpy or MotorMouth"],
          ["Western Australia", "FuelWatch, app and website"],
          ["South Australia", "RAA, app and website"],
          ["Tasmania", "FuelCheck TAS, app and website"],
          ["Northern Territory", "MyFuel NT, website"],
        ],
        "auFuel"
      )
    ),
    section(
      "safety",
      "When something goes wrong",
      ul(
        [
          "[Emergency Plus](https://emergencyapp.triplezero.gov.au/) is a free app of the Australian emergency services. It shows where you are, so that you can read it out when you call 000.",
          "[Hazards Near Me NSW](https://www.rfs.nsw.gov.au/news-and-media/stay-up-to-date/hazards-near-me-nsw) warns of bush fires, floods and storms in New South Wales. For the other states look up the service of that state.",
          "[Plan My Walk](https://www.mountainsafety.org.nz/about-plan-my-walk/) helps you plan a hike in New Zealand and shows warnings for the track and the weather. It does not call for help.",
        ],
        "auEmergencyApp",
        "nswHazards",
        "nzWalk"
      ),
      p(
        "In the outback and in the mountains there is often no signal. Tell somebody where you are going, and read [the emergency numbers and official pages](/safety) before you leave."
      )
    ),
    section(
      "other",
      "Maps, money and company",
      ul([
        "Organic Maps works without a signal once you have downloaded the area. Google Maps can save an area too.",
        "Splitwise keeps track of who paid for fuel and food.",
        "This site has [shared rides](/rides), [gear to borrow](/marketplace/rentals) and [a budget calculator](/tools/budget).",
      ])
    ),
  ],
  faq: [
    faq(
      "Which app finds free places to camp?",
      "CamperMate and WikiCamps show them in both countries. Check the sign when you arrive, because the council or the park sets the rules and can change them."
    ),
    faq(
      "Do I need a parking app?",
      "Often a card is enough. In Brisbane the meters take cards but no cash, and some zones can be paid only by app.",
      "parkBrisbane"
    ),
  ],
  jobs: [
    { href: "/jobs/in/australia", label: "All travel jobs in Australia" },
    { href: "/jobs/in/new-zealand", label: "Jobs in New Zealand" },
  ],
};

export const GUIDES: Guide[] = [
  australia,
  newZealand,
  canada,
  unitedKingdom,
  ireland,
  japan,
  firstJob,
  scams,
  ski,
  buyingCar,
  apps,
];

export function findGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

/** Sources used by a guide, numbered in order of first use. */
export function guideSources(guide: Guide): SourceId[] {
  const ids = [
    ...guide.answer,
    ...guide.sections.flatMap((s) => s.blocks),
    ...guide.faq,
  ].flatMap((b) => b.src ?? []);
  return [...new Set(ids)];
}

/** What the guide pages say themselves; translated together with the guides. */
export const LABELS = {
  index: "Working holiday and seasonal job guides",
  intro:
    "Plain guides to working holiday visas, pay, tax and seasonal jobs, with links to the official sources and the date they were checked.",
  all: "All guides",
  updated: "Updated {{date}}",
  onThisPage: "On this page",
  questions: "Common questions",
  jobs: "Find jobs",
  sources: "Sources",
  source: "Source",
  sourcesIntro:
    "Figures were collected from these official sources on {{date}}. Rules and fees change, so confirm them on the linked page before you apply or pay.",
  noSources: "This guide is practical advice and quotes no official figures.",
  disclaimer:
    "This is general information, not migration, tax or legal advice. Rules change; the official page decides.",
} as const;

/**
 * The operator's own book. It exists in Czech only, so only Czech readers see
 * it, and the label says that it is an advert.
 */
export const OWN_BOOK = {
  language: "cs",
  label: "Reklama na naši knihu",
  title: "Kompletní cestovatelský průvodce",
  text: "Sepsali jsme, co jsme se naučili za víc než deset let na cestách: letenky, pojištění, peníze, spaní i zdraví. Má 235 stran a je v PDF.",
  link: "Prohlédnout knihu",
  href: "https://svetzamalo.cz/book/kompletni-pruvodce?utm_source=backpackerportal",
  freeLink: "Kratší knížka zdarma",
  freeHref: "https://svetzamalo.cz/book?utm_source=backpackerportal",
} as const;

/** English is at /guides, every other language at /<language>/guides. */
export const GUIDE_LANGUAGES = [
  "cs",
  "de",
  "es",
  "fr",
  "it",
  "ja",
  "ko",
  "nl",
  "pl",
  "pt",
  "ru",
  "th",
  "tr",
  "vi",
  "zh",
];

export const isGuideLanguage = (language?: string): language is string =>
  GUIDE_LANGUAGES.includes(language ?? "");

export const guidePath = (language: string, slug?: string): string =>
  `${isGuideLanguage(language) ? `/${language}` : ""}/guides${slug ? `/${slug}` : ""}`;

/** Where the same page is in every language, for search engines. */
export const guideAlternates = (slug?: string): Record<string, string> =>
  Object.fromEntries(
    ["en", ...GUIDE_LANGUAGES, "x-default"].map((language) => [
      language,
      SITE + guidePath(language, slug),
    ])
  );

/** From the English text to the same text in another language. */
export type GuideTexts = Record<string, string>;

/** A text that is not translated yet stays in English. */
export function guideText(
  texts: GuideTexts | undefined,
  language: string,
  english: string,
  values: Record<string, string> = {}
): string {
  return (texts?.[english] ?? english)
    .replace(/\{\{(\w+)\}\}/g, (whole, name: string) => values[name] ?? whole)
    .replaceAll("](/guides/", `](${guidePath(language)}/`);
}

/** The day in words, with the years the official pages use. */
export const guideDay = (day: string, language: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(
    language === "en" ? "en-GB" : `${language}-u-ca-gregory`,
    { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }
  );

const GUIDE_PAGES = [
  {
    slug: undefined,
    lastmod:
      GUIDES.map((g) => g.updated)
        .sort()
        .at(-1) ?? CHECKED_ON,
  },
  ...GUIDES.map((g) => ({ slug: g.slug, lastmod: g.updated })),
];

/** Paths and dates for the sitemap. */
export const guideUrls: { path: string; lastmod: string }[] = [
  "en",
  ...GUIDE_LANGUAGES,
].flatMap((language) =>
  GUIDE_PAGES.map(({ slug, lastmod }) => ({
    path: guidePath(language, slug),
    lastmod,
  }))
);

/** Compact machine-readable list (MCP server, llms.txt). */
export const guideSummaries: {
  slug: string;
  title: string;
  summary: string;
  url: string;
}[] = GUIDES.map((g) => ({
  slug: g.slug,
  title: g.title,
  summary: g.summary,
  url: `${SITE}/guides/${g.slug}`,
}));
