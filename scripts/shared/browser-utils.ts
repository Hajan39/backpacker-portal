/**
 * Shared Playwright browser initialization for all job scrapers.
 */

import { type Browser, chromium, type Page } from "playwright";

export type BrowserInstance = {
  browser: Browser;
  page: Page;
};

/**
 * Launch a Playwright browser that identifies itself honestly, with
 * resource-blocking rules, then return the browser and a ready page.
 *
 * The importer must never disguise itself as a regular visitor: if a site
 * blocks this user agent, that is the site's decision and the source has to
 * be dropped or covered by an official feed or written permission.
 *
 * @param opts.locale     - Playwright locale string (default: "en-US")
 * @param opts.timezone   - Playwright timezoneId string (default: "UTC")
 */
export async function createBrowser(opts?: {
  locale?: string;
  timezone?: string;
}): Promise<BrowserInstance> {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    userAgent:
      "BackpackerPortalBot/1.0 (+https://www.backpackerportal.com/info/contact)",
    viewport: { width: 1920, height: 1080 },
    locale: opts?.locale ?? "en-US",
    timezoneId: opts?.timezone ?? "UTC",
  });

  const page = await context.newPage();

  // Block unnecessary resources to speed up scraping
  await page.route("**/*.{png,jpg,jpeg,gif,svg,woff,woff2}", (r) => r.abort());
  await page.route("**/analytics**", (r) => r.abort());
  await page.route("**/tracking**", (r) => r.abort());

  return { browser, page };
}
