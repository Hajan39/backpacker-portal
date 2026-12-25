import type { CountryCode } from "@/pages/tools/facts";

/**
 * Emergency numbers and official pages. Every line was checked on CHECKED_ON
 * against the page listed as its source. To review: open each source, correct
 * the line, and only then move the date. After STALE_DAYS the page warns.
 * Never add a number that is not on the page given with it.
 */
export const CHECKED_ON = "2026-12-25";
export const STALE_DAYS = 365;

const DAY_MS = 24 * 60 * 60 * 1000;
export const isStale = (today: string, checked = CHECKED_ON): boolean =>
  Date.parse(today) - Date.parse(checked) > STALE_DAYS * DAY_MS;

export type LineKind =
  | "all"
  | "police"
  | "fireAmbulance"
  | "mobile"
  | "text"
  | "tty"
  | "notUrgent"
  | "health"
  | "visitors";

type Source = { title: string; url: string };
export type SafetyLine = { kind: LineKind; number: string; source: Source };

const fco = (country: string, name: string): Source => ({
  title: `GOV.UK travel advice: ${name}`,
  url: `https://www.gov.uk/foreign-travel-advice/${country}/getting-help`,
});
const AU = {
  title: "Triple Zero, Australian Government",
  url: "https://www.triplezero.gov.au/triple-zero/other-emergency-numbers",
};
const IE = {
  title: "112.ie, Emergency Call Answering Service",
  url: "https://112.ie/emergency-sms-service/",
};
const GB = {
  title: "GOV.UK: 999 and 112",
  url: "https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers",
};
const JP_HOTLINE = {
  title: "Japan National Tourism Organization",
  url: "https://www.japan.travel/en/plan/hotline/",
};

export const SAFETY: Record<
  CountryCode,
  { lines: SafetyLine[]; pages: Source[] }
> = {
  AU: {
    lines: [
      { kind: "all", number: "000", source: fco("australia", "Australia") },
      { kind: "mobile", number: "112", source: AU },
      { kind: "tty", number: "106", source: AU },
    ],
    pages: [
      { title: "Triple Zero", url: "https://www.triplezero.gov.au/" },
      { title: "Bureau of Meteorology", url: "https://www.bom.gov.au/" },
    ],
  },
  NZ: {
    lines: [
      { kind: "all", number: "111", source: fco("new-zealand", "New Zealand") },
      {
        kind: "notUrgent",
        number: "105",
        source: {
          title: "New Zealand Police: 105",
          url: "https://www.police.govt.nz/105info",
        },
      },
      {
        kind: "health",
        number: "0800 611 116",
        source: {
          title: "Immigration New Zealand: emergency services",
          url: "https://www.immigration.govt.nz/live/staying-safe-and-knowing-your-rights/police-emergency-services-and-natural-disasters/",
        },
      },
    ],
    pages: [
      {
        title: "New Zealand Police: calling 111, also by text",
        url: "https://www.police.govt.nz/contact-us/calling-emergency-111",
      },
      { title: "AdventureSmart", url: "https://www.adventuresmart.nz/" },
    ],
  },
  CA: {
    lines: [{ kind: "all", number: "911", source: fco("canada", "Canada") }],
    pages: [
      {
        title: "CRTC: 9-1-1 services, also by text",
        url: "https://crtc.gc.ca/eng/phone/911/can.htm",
      },
      { title: "Parks Canada", url: "https://parks.canada.ca/" },
    ],
  },
  GB: {
    lines: [
      { kind: "all", number: "999", source: GB },
      { kind: "all", number: "112", source: GB },
      {
        kind: "notUrgent",
        number: "101",
        source: {
          title: "GOV.UK: Contact the police",
          url: "https://www.gov.uk/contact-police",
        },
      },
    ],
    pages: [
      {
        title: "Met Office: weather warnings",
        url: "https://weather.metoffice.gov.uk/warnings-and-advice/uk-warnings",
      },
      {
        title: "Met Office: calling out mountain rescue",
        url: "https://weather.metoffice.gov.uk/specialist-forecasts/mountain/mountaineering-routes-and-advice/calling-out-mountain-rescue",
      },
    ],
  },
  IE: {
    lines: [
      { kind: "all", number: "112", source: fco("ireland", "Ireland") },
      { kind: "all", number: "999", source: fco("ireland", "Ireland") },
      { kind: "text", number: "112", source: IE },
    ],
    pages: [
      {
        title: "gov.ie: How to contact emergency services",
        url: "https://www.gov.ie/en/service/89da6-how-to-contact-emergency-services-in-ireland/",
      },
      {
        title: "HSE: When to call 112 or 999",
        url: "https://www2.hse.ie/emergencies/when-to-call-112-or-999/",
      },
    ],
  },
  JP: {
    lines: [
      { kind: "police", number: "110", source: fco("japan", "Japan") },
      { kind: "fireAmbulance", number: "119", source: fco("japan", "Japan") },
      { kind: "visitors", number: "050-3816-2787", source: JP_HOTLINE },
    ],
    pages: [
      {
        title: "JNTO: Staying safe in Japan",
        url: "https://www.japan.travel/en/plan/emergencies/",
      },
      {
        title: "Japan Meteorological Agency",
        url: "https://www.jma.go.jp/jma/indexe.html",
      },
    ],
  },
};

export const PREPARE = [
  "tell",
  "weather",
  "documents",
  "insurance",
  "signal",
  "swim",
] as const;
