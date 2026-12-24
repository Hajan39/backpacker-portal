import type { SiteConfig } from "./types.ts";

// CoolWorks, SeasonWorkers, Dave's ESL Cafe and Backdoor Jobs were dropped in
// December 2026: their pages no longer list anything this importer can read.
export const SITES: SiteConfig[] = [
  {
    source: "anyworkanywhere",
    name: "Anywork Anywhere",
    listingUrl: "https://www.anyworkanywhere.com/jobs/",
    jobLinkPatterns: ["/job/", "/jobs/view/", "/listing/"],
    idPrefix: "awa-",
    idRegex: /\/(?:job|jobs\/view|listing)\/([^/]+)\/?$/,
    defaultLocation: "Worldwide",
    defaultCurrency: "USD",
    locale: "en-GB",
    timezoneId: "Europe/London",
  },
];
