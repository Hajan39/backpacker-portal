/**
 * Shared Playwright browser initialization for all job scrapers.
 */

import { type Browser, chromium, type Page } from "playwright";

export type BrowserInstance = {
  browser: Browser;
  page: Page;
};

/**
 * Launch a Playwright browser with standard anti-detection settings and
 * resource-blocking rules, then return the browser and a ready page.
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
    args: [
      "--disable-blink-features=AutomationControlled",
      "--no-sandbox",
      "--disable-setuid-sandbox",
    ],
  });

  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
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
