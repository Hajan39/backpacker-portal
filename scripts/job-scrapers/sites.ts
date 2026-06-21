import type { SiteConfig } from "./types.ts";

export const SITES: SiteConfig[] = [
  {
    source: "coolworks",
    name: "CoolWorks",
    listingUrl: "https://www.coolworks.com/find-a-job",
    jobLinkPatterns: ["/jobs/", "/employer/", "/show-job"],
    idPrefix: "cw-",
    idRegex: /\/(\d+)\/?$/,
    defaultLocation: "USA",
    defaultCurrency: "USD",
    locale: "en-US",
    timezoneId: "America/Denver",
  },
  {
    source: "seasonworkers",
    name: "SeasonWorkers",
    listingUrl: "https://www.seasonworkers.com/jobs/",
    jobLinkPatterns: ["/jobs/", "/job/"],
    idPrefix: "sw-",
    idRegex: /\/jobs\/([^/]+)\/?$/,
    defaultLocation: "Europe",
    defaultCurrency: "GBP",
    locale: "en-GB",
    timezoneId: "Europe/London",
  },
];
