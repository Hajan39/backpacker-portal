/**
 * Rules for a private vehicle sale, by region.
 *
 * A fact may be added only after its official government page has been opened
 * and read: `source` is that page and `checked` the day it was read. Sentences
 * live in public/locales/<lng>/carsale.json under `fact.<key>`; numbers and
 * official names are passed as `params`, so they are never repeated in the
 * translations.
 */
export const QUESTIONS = {
  seller: ["report", "certificate", "papers"],
  buyer: ["register", "debt", "theft", "drive"],
} as const;

export type Side = keyof typeof QUESTIONS;

export type Fact = {
  side: Side;
  key: string;
  /** The question this answers; the others stay listed as open. */
  answers?: (typeof QUESTIONS)[Side][number];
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

type Details = Pick<Fact, "answers" | "params">;

/** Facts that rest on one page, all read on the same day. */
const page =
  (source: string, checked = "2026-12-23") =>
  (side: Side, key: string, details: Details = {}): Fact => ({
    side,
    key,
    source,
    checked,
    ...details,
  });

const NSW = "https://www.nsw.gov.au/driving-boating-and-transport";
const NSW_TRANSFER = `${NSW}/driving-nsw/vehicle-registration/transferring-or-cancelling-registration`;
const nswSelling = page(
  `${NSW}/buying-and-selling-vehicles/selling-a-used-car`
);
const nswUsed = page(
  `${NSW}/buying-and-selling-vehicles/buying-a-used-vehicle`
);
const nswSeller = page(
  `${NSW_TRANSFER}/transferring-registration-when-selling-a-vehicle`
);
const nswBuyer = page(
  `${NSW_TRANSFER}/transferring-registration-when-buying-a-vehicle`
);

const QLD = "https://www.qld.gov.au/transport/registration/transfer";
const qldSeller = page(`${QLD}/seller-transfer`);
const qldBuyer = page(`${QLD}/buyer-transfer`);

const WA =
  "https://www.transport.wa.gov.au/licensing/vehicle/buy-sell-transfer";
const waSeller = page(`${WA}/sell`);
const waBuyer = page(`${WA}/buy`);
const WA_AUTHORITY = "Department of Transport and Major Infrastructure";

const ukTell = page("https://www.gov.uk/sold-bought-vehicle");
const ukChecks = page("https://www.gov.uk/checks-when-buying-a-used-car");
const ukMot = page("https://www.gov.uk/getting-an-mot");

const ICBC = "https://www.icbc.com/vehicle-registration";
const bcSell = page(`${ICBC}/sell-vehicle/Selling-a-used-vehicle`);
const bcBuy = page(`${ICBC}/buy-vehicle/buy-a-used-vehicle`);

const ON = "https://www.ontario.ca/page/buy-or-sell-used-vehicle-ontario";
const on = page(ON);
const UVIP = "Used Vehicle Information Package (UVIP)";

const AB_TRANSFER = "https://www.alberta.ca/transfer-vehicle-registration";
const abBill = page("https://www.alberta.ca/final-steps-before-you-purchase");
const abInspect = page("https://www.alberta.ca/inspect-before-you-buy");
const abTransfer = page(AB_TRANSFER);

const QC =
  "https://saaq.gouv.qc.ca/en/vehicle-registration/registering-vehicle/automobile-motor-home/passenger-vehicle-between-individuals";
const qc = page(QC);

const PPSR: Authority = {
  name: "Personal Property Securities Register (PPSR)",
  url: "https://www.ppsr.gov.au/",
};

const au = (
  id: string,
  area: string,
  name: string,
  url: string,
  facts: Fact[] = []
): Region => ({
  id,
  country: "AU",
  area,
  authorities: [{ name, url }, PPSR],
  facts,
});

const ca = (
  id: string,
  area: string,
  name: string,
  url: string,
  facts: Fact[]
): Region => ({
  id,
  country: "CA",
  area,
  authorities: [{ name, url }],
  facts,
});

export const REGIONS: Region[] = [
  au("au-nsw", "New South Wales", "NSW Government", NSW_TRANSFER, [
    nswSelling("seller", "tellAuthorityForm", {
      answers: "report",
      params: {
        authority: "Service NSW",
        days: 14,
        form: "notice of disposal",
      },
    }),
    nswSeller("seller", "proofToBuyer", { answers: "papers" }),
    nswSelling("seller", "noDebtSeller"),
    nswBuyer("buyer", "transferWithin", {
      answers: "register",
      params: { days: 14 },
    }),
    nswUsed("buyer", "debtRegister", {
      answers: "debt",
      params: { register: "PPSR" },
    }),
    nswBuyer("buyer", "ctpTransfers", { answers: "drive" }),
  ]),
  au("au-vic", "Victoria", "VicRoads", "https://www.vicroads.vic.gov.au/"),
  au("au-qld", "Queensland", "Queensland Government", QLD, [
    qldSeller("seller", "giveCertificate", {
      answers: "certificate",
      params: {
        certificate: "safety certificate / certificate of inspection",
      },
    }),
    qldSeller("seller", "recommendSellerTransfer", {
      answers: "report",
      params: { authority: "Queensland Government" },
    }),
    qldBuyer("buyer", "transferWithin", {
      answers: "register",
      params: { days: 14 },
    }),
  ]),
  au("au-wa", "Western Australia", "Transport WA", WA, [
    waSeller("seller", "tellNewOwner", {
      answers: "report",
      params: { authority: WA_AUTHORITY, days: 7 },
    }),
    waSeller("seller", "giveBuyer", {
      answers: "papers",
      params: { document: "vehicle licence paper" },
    }),
    waBuyer("buyer", "buyerTell", {
      answers: "register",
      params: { authority: WA_AUTHORITY, days: 14 },
    }),
    waBuyer("buyer", "writtenOff", { params: { register: "PPSR" } }),
  ]),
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
  ca("ca-bc", "British Columbia", "ICBC", ICBC, [
    bcSell("seller", "goTogether", {
      answers: "report",
      params: { authority: "ICBC", place: "Autoplan broker" },
    }),
    bcSell("seller", "giveBuyer", {
      answers: "papers",
      params: { document: "vehicle registration (APV250)" },
    }),
    bcBuy("seller", "bothSign", {
      params: { form: "Transfer/Tax Form (APV9T)" },
    }),
    bcSell("seller", "removePlates"),
    bcSell("buyer", "registerWith", {
      answers: "register",
      params: { authority: "ICBC", days: 10 },
    }),
    bcBuy("buyer", "historyTheft", { answers: "theft" }),
  ]),
  ca("ca-ab", "Alberta", "Government of Alberta", AB_TRANSFER, [
    abBill("seller", "billOfSaleShould", { answers: "papers" }),
    abInspect("buyer", "lienAgent", {
      answers: "debt",
      params: { agent: "Alberta registry agent" },
    }),
    abTransfer("buyer", "reuseOwnPlate", { params: { days: 14 } }),
    abTransfer("buyer", "insuranceToRegister", { answers: "drive" }),
  ]),
  ca("ca-on", "Ontario", "Government of Ontario", ON, [
    on("seller", "mustProvide", {
      answers: "papers",
      params: { document: UVIP },
    }),
    on("seller", "billOfSaleSigned"),
    on("seller", "safetyIfRequired", { answers: "certificate" }),
    on("seller", "keepPlates"),
    on("buyer", "registerWith", {
      answers: "register",
      params: { authority: "ServiceOntario", days: 6 },
    }),
    on("buyer", "debtDocument", {
      answers: "debt",
      params: { document: UVIP },
    }),
    on("buyer", "theftMismatch", {
      answers: "theft",
      params: { document: UVIP },
    }),
    on("buyer", "insuranceToRegister", { answers: "drive" }),
  ]),
  ca("ca-qc", "Québec", "SAAQ", QC, [
    qc("seller", "sellerLiable"),
    qc("buyer", "acceptOnline", {
      answers: "register",
      params: { service: "SAAQclic", hours: 48 },
    }),
    qc("buyer", "debtRegister", {
      answers: "debt",
      params: { register: "Registre des droits personnels et réels mobiliers" },
    }),
    qc("buyer", "liabilityInsurance", {
      answers: "drive",
      params: { amount: "CAD 50,000" },
    }),
  ]),
  {
    id: "gb",
    country: "GB",
    authorities: [
      { name: "GOV.UK", url: "https://www.gov.uk/sold-bought-vehicle" },
    ],
    facts: [
      ukTell("seller", "sellerTell", {
        answers: "report",
        params: { authority: "DVLA" },
      }),
      ukTell("seller", "taxRefund", { params: { authority: "DVLA" } }),
      ukTell("buyer", "taxBeforeDriving", { answers: "drive" }),
      ukChecks("buyer", "insureBeforeDriving"),
      ukChecks("buyer", "logBookStolen", {
        answers: "theft",
        params: {
          document: "V5C",
          mark: "DVL",
          from1: "BG8229501",
          to1: "BG9999030",
          from2: "BI2305501",
          to2: "BI2800000",
        },
      }),
      ukChecks("buyer", "matchVin", { params: { document: "V5C" } }),
      ukChecks("buyer", "testHistory", { params: { certificate: "MOT" } }),
      ukMot("buyer", "testDue", { params: { certificate: "MOT", years: 3 } }),
    ],
  },
  {
    id: "ie",
    country: "IE",
    authorities: [{ name: "gov.ie", url: "https://www.gov.ie/" }],
    facts: [],
  },
];
