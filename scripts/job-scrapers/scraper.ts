import { type Browser, chromium, type Page } from "playwright";
import {
  CATEGORY_MAPPING,
  DURATION_MAPPING,
  type ScrapedJob,
  type SiteConfig,
} from "./types.ts";

const MONTH_REGEX = /(\d+)\s*month/;
const URL_STRIP_HASH = /[?#].*$/;
const URL_STRIP_TRAILING_SLASH = /\/$/;
const SALARY_REGEXES = [
  { regex: /(?:nzd?|\$nz)\s*([\d,]+(?:\.\d{2})?)/i, currency: "NZD" },
  { regex: /(?:aud?|\$au)\s*([\d,]+(?:\.\d{2})?)/i, currency: "AUD" },
  { regex: /(?:usd?)\s*([\d,]+(?:\.\d{2})?)/i, currency: "USD" },
  { regex: /(?:gbp|£)\s*([\d,]+(?:\.\d{2})?)/i, currency: "GBP" },
  { regex: /(?:eur|€)\s*([\d,]+(?:\.\d{2})?)/i, currency: "EUR" },
  { regex: /\$\s*([\d,]+(?:\.\d{2})?)/i, currency: "" },
  { regex: /([\d,]+(?:\.\d{2})?)\s*(?:per|p)\/?(?:hr|hour)/i, currency: "" },
  { regex: /([\d,]+(?:\.\d{2})?)\s*(?:per|p)\/?(?:wk|week)/i, currency: "" },
] as const;

const randomDelay = (min = 500, max = 1500): Promise<void> => {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise((resolve) => setTimeout(resolve, delay));
};

function detectCategory(text: string): string {
  const lower = text.toLowerCase();
  for (const [keyword, category] of Object.entries(CATEGORY_MAPPING)) {
    if (lower.includes(keyword)) {
      return category;
    }
  }
  return "OTHER";
}

function detectDuration(text: string): string {
  const lower = text.toLowerCase();
  for (const [keyword, duration] of Object.entries(DURATION_MAPPING)) {
    if (lower.includes(keyword)) {
      return duration;
    }
  }
  if (lower.includes("month")) {
    const match = lower.match(MONTH_REGEX);
    if (match) {
      const months = Number.parseInt(match[1], 10);
      if (months <= 3) {
        return "1-3 months";
      }
      if (months <= 6) {
        return "3-6 months";
      }
      return "6+ months";
    }
  }
  return "FULL_TIME";
}

function parseSalary(
  text: string,
  defaultCurrency: string
): {
  amount: number | null;
  currency: string | null;
  frequency: string | null;
  rawText: string | null;
} {
  if (!text) {
    return { amount: null, currency: null, frequency: null, rawText: null };
  }

  const lower = text.toLowerCase();

  let amount: number | null = null;
  let currency: string | null = null;

  for (const { regex, currency: cur } of SALARY_REGEXES) {
    const match = text.match(regex);
    if (match) {
      const parsed = Number.parseFloat(match[1].replace(/,/g, ""));
      if (!Number.isFinite(parsed)) {
        continue;
      }
      amount = parsed;
      currency = cur || defaultCurrency;
      break;
    }
  }

  let frequency: string | null = null;
  if (amount) {
    if (
      lower.includes("/hr") ||
      lower.includes("per hour") ||
      lower.includes("hourly")
    ) {
      frequency = "hourly";
    } else if (
      lower.includes("/day") ||
      lower.includes("per day") ||
      lower.includes("daily")
    ) {
      frequency = "daily";
    } else if (
      lower.includes("/week") ||
      lower.includes("per week") ||
      lower.includes("weekly")
    ) {
      frequency = "weekly";
    } else if (
      lower.includes("/month") ||
      lower.includes("per month") ||
      lower.includes("monthly")
    ) {
      frequency = "monthly";
    } else if (
      lower.includes("/year") ||
      lower.includes("per annum") ||
      lower.includes("annually")
    ) {
      frequency = "yearly";
    } else {
      frequency = "hourly";
    }
  }

  return { amount, currency, frequency, rawText: text };
}

function hasAccommodation(text: string): boolean {
  const lower = text.toLowerCase();
  return [
    "accommodation provided",
    "accommodation included",
    "accom provided",
    "accom included",
    "free accommodation",
    "staff accommodation",
    "live-in",
    "live in",
    "room included",
    "housing provided",
    "housing included",
    "on-site accommodation",
  ].some((kw) => lower.includes(kw));
}

function extractTags(title: string, description: string): string[] {
  const tags: Set<string> = new Set();
  const combined = `${title} ${description}`.toLowerCase();
  for (const kw of [
    "backpacker",
    "working holiday",
    "visa",
    "accommodation",
    "seasonal",
    "fruit picking",
    "farm",
    "hostel",
    "hotel",
    "restaurant",
    "cafe",
    "bar",
    "kitchen",
    "outdoor",
    "adventure",
    "ski",
    "snowboard",
    "beach",
    "island",
    "remote",
    "vineyard",
    "winery",
    "no experience",
    "training provided",
    "immediate start",
    "flexible",
    "part-time",
    "full-time",
    "national park",
    "ranch",
    "camp",
    "summer",
    "winter",
  ]) {
    if (combined.includes(kw)) {
      tags.add(kw.replace(/\s+/g, "-"));
    }
  }
  return Array.from(tags).slice(0, 10);
}

function makeExternalId(
  url: string,
  idPrefix: string,
  idRegex?: RegExp
): string {
  if (idRegex) {
    const match = url.match(idRegex);
    if (match) {
      return `${idPrefix}${match[1]}`;
    }
  }
  // Fallback: slug from last meaningful URL segment
  const slug =
    url
      .replace(URL_STRIP_HASH, "")
      .replace(URL_STRIP_TRAILING_SLASH, "")
      .split("/")
      .at(-1) ?? "";
  if (slug.length > 2) {
    return `${idPrefix}${slug}`;
  }
  // Last resort: base64 hash of URL
  return `${idPrefix}${Buffer.from(url).toString("base64").slice(0, 12)}`;
}

export class GenericJobScraper {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private readonly config: SiteConfig;

  constructor(config: SiteConfig) {
    this.config = config;
  }

  async init(): Promise<void> {
    console.log(`🚀 [${this.config.name}] Initializing browser...`);
    this.browser = await chromium.launch({
      headless: true,
      args: [
        "--disable-blink-features=AutomationControlled",
        "--no-sandbox",
        "--disable-setuid-sandbox",
      ],
    });
    const context = await this.browser.newContext({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      viewport: { width: 1920, height: 1080 },
      locale: this.config.locale ?? "en-US",
      timezoneId: this.config.timezoneId ?? "UTC",
    });
    this.page = await context.newPage();
    await this.page.route("**/*.{png,jpg,jpeg,gif,svg,woff,woff2}", (r) =>
      r.abort()
    );
    await this.page.route("**/analytics**", (r) => r.abort());
    await this.page.route("**/tracking**", (r) => r.abort());
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  private async collectUrlsFromPage(): Promise<string[]> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }
    const patterns = this.config.jobLinkPatterns;
    const patternStr = JSON.stringify(patterns);

    const found = (await this.page.evaluate(`
      (function(patterns) {
        var seen = {};
        var links = [];
        var allAnchors = document.querySelectorAll('a[href]');
        for (var i = 0; i < allAnchors.length; i++) {
          var href = allAnchors[i].href;
          if (!href || seen[href]) continue;
          for (var j = 0; j < patterns.length; j++) {
            if (href.indexOf(patterns[j]) >= 0) {
              seen[href] = true;
              links.push(href);
              break;
            }
          }
        }
        return links;
      })(${patternStr})
    `)) as string[];

    if (found.length === 0) {
      const totalLinks = (await this.page.evaluate(
        `document.querySelectorAll('a[href]').length`
      )) as number;
      const pageTitle = await this.page.title();
      console.log(
        `  ⚠️  [${this.config.name}] 0 matching URLs on "${pageTitle}" (${totalLinks} total links)`
      );
    }

    return found;
  }

  async getJobUrls(): Promise<string[]> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    const pagesToVisit = [
      this.config.listingUrl,
      ...(this.config.seedUrls ?? []),
    ];
    const allUrls: string[] = [];

    for (const pageUrl of pagesToVisit) {
      console.log(`📍 [${this.config.name}] Navigating to ${pageUrl}`);
      await this.page.goto(pageUrl, {
        waitUntil: "domcontentloaded",
        timeout: 60_000,
      });

      // Wait for Cloudflare if needed
      try {
        await this.page.waitForSelector(
          'body:not(:has-text("Just a moment"))',
          { timeout: 30_000 }
        );
      } catch {
        console.log(`⏳ [${this.config.name}] Waiting for challenge...`);
        await this.page.waitForTimeout(10_000);
      }
      await randomDelay(2000, 4000);

      const urls = await this.collectUrlsFromPage();
      allUrls.push(...urls);
    }

    // Deduplicate, filter out seed/listing pages, apply minPathSegments
    const listingUrls = new Set(pagesToVisit);
    const seen = new Set<string>();
    const filtered = allUrls.filter((u) => {
      if (seen.has(u)) {
        return false;
      }
      seen.add(u);

      // Remove the listing/seed pages themselves
      if (listingUrls.has(u) || listingUrls.has(`${u}/`)) {
        return false;
      }
      if (u.endsWith("/jobs/") || u.endsWith("/jobs")) {
        return false;
      }

      // Apply minimum path depth (to filter category/navigation pages)
      if (this.config.minPathSegments) {
        try {
          const { pathname } = new URL(u);
          const depth = pathname.split("/").filter(Boolean).length;
          if (depth < this.config.minPathSegments) {
            return false;
          }
        } catch {
          return false;
        }
      }

      return true;
    });

    console.log(`📋 [${this.config.name}] Found ${filtered.length} job URLs`);
    return filtered;
  }

  async scrapeJobPage(url: string): Promise<ScrapedJob | null> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    try {
      console.log(`  📄 Scraping: ${url}`);
      await this.page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      await randomDelay(800, 1800);

      const jobData = (await this.page.evaluate(`
        (function() {
          function getText(selector) {
            var el = document.querySelector(selector);
            return el && el.textContent ? el.textContent.trim() : "";
          }

          var title = "", company = "", location = "", description = "", salaryText = "", postedDate = "";

          // Title: try headings then meta
          var titleSelectors = ["h1", ".job-title", ".position-title", '[itemprop="title"]', "h2.title", ".listing-title"];
          for (var i = 0; i < titleSelectors.length; i++) {
            var t = getText(titleSelectors[i]);
            if (t && t.length > 2 && t.length < 250) { title = t; break; }
          }
          if (!title) {
            var metaTitle = document.querySelector('meta[property="og:title"]');
            if (metaTitle) title = (metaTitle.getAttribute("content") || "").replace(/\\s*[-|].*$/, "").trim();
          }

          // Company + Location: scan definition lists, tables, and labelled spans
          var labelMap = {
            company: ["company", "employer", "organisation", "organization", "business"],
            location: ["location", "area", "region", "city", "where", "place"],
            salary:   ["salary", "pay", "wage", "rate", "compensation", "remuneration"],
            posted:   ["posted", "date", "listed", "added"],
          };

          // DL approach (dt/dd pairs)
          document.querySelectorAll("dl").forEach(function(dl) {
            var dts = dl.querySelectorAll("dt");
            var dds = dl.querySelectorAll("dd");
            for (var i = 0; i < dts.length && i < dds.length; i++) {
              var label = (dts[i].textContent || "").toLowerCase().trim();
              var value = (dds[i].textContent || "").trim();
              if (labelMap.company.some(function(k){return label.indexOf(k)>=0;})) company = company || value;
              else if (labelMap.location.some(function(k){return label.indexOf(k)>=0;})) location = location || value;
              else if (labelMap.salary.some(function(k){return label.indexOf(k)>=0;})) salaryText = salaryText || value;
              else if (labelMap.posted.some(function(k){return label.indexOf(k)>=0;})) postedDate = postedDate || value;
            }
          });

          // Table approach
          document.querySelectorAll("table tr").forEach(function(row) {
            var cells = row.querySelectorAll("td, th");
            if (cells.length < 2) return;
            var label = (cells[0].textContent || "").toLowerCase().trim();
            var value = (cells[1].textContent || "").trim();
            if (labelMap.company.some(function(k){return label.indexOf(k)>=0;})) company = company || value;
            else if (labelMap.location.some(function(k){return label.indexOf(k)>=0;})) location = location || value;
            else if (labelMap.salary.some(function(k){return label.indexOf(k)>=0;})) salaryText = salaryText || value;
            else if (labelMap.posted.some(function(k){return label.indexOf(k)>=0;})) postedDate = postedDate || value;
          });

          // Labelled span/div approach
          document.querySelectorAll("[class*='company'],[class*='employer'],[itemprop='hiringOrganization'] [itemprop='name']").forEach(function(el) {
            company = company || (el.textContent || "").trim();
          });
          document.querySelectorAll("[class*='location'],[class*='place'],[itemprop='jobLocation'] [itemprop='name']").forEach(function(el) {
            location = location || (el.textContent || "").trim();
          });

          // Description
          var descSelectors = [
            "[itemprop='description']", ".job-description", ".job-details",
            ".description", ".content", "article", ".detail-content", ".main-content", "main"
          ];
          for (var d = 0; d < descSelectors.length; d++) {
            var descText = getText(descSelectors[d]);
            if (descText && descText.length > 80) { description = descText; break; }
          }
          if (!description) {
            var body = document.querySelector("body");
            description = body ? (body.textContent || "").trim().slice(0, 5000) : "";
          }
          description = description.replace(/\\s{3,}/g, "\\n\\n").replace(/\\n{4,}/g, "\\n\\n").trim();

          return { title, company, location, description, salaryText, postedDate, pageText: document.body.textContent || "" };
        })()
      `)) as {
        title: string;
        company: string;
        location: string;
        description: string;
        salaryText: string;
        postedDate: string;
        pageText: string;
      };

      if (!jobData.title) {
        console.log(`  ⚠️  No title found at ${url}`);
        return null;
      }

      const salarySource = jobData.salaryText || jobData.pageText;
      const salary = parseSalary(salarySource, this.config.defaultCurrency);
      const combinedText = `${jobData.title} ${jobData.description}`;

      return {
        externalId: makeExternalId(
          url,
          this.config.idPrefix,
          this.config.idRegex
        ),
        title: jobData.title,
        company: jobData.company || "Unknown",
        location: jobData.location || this.config.defaultLocation,
        description:
          jobData.description || `Job at ${jobData.company}: ${jobData.title}`,
        salaryText: salary.rawText,
        salaryAmount: salary.amount,
        salaryCurrency: salary.currency,
        salaryFrequency: salary.frequency,
        category: detectCategory(combinedText),
        duration: detectDuration(combinedText),
        accommodation: hasAccommodation(
          jobData.description || jobData.pageText
        ),
        sourceUrl: url,
        postedDate: jobData.postedDate || null,
        tags: extractTags(jobData.title, jobData.description),
      };
    } catch (err) {
      console.error(`  ❌ Error scraping ${url}:`, err);
      return null;
    }
  }

  async scrapeAll(maxJobs = 50): Promise<ScrapedJob[]> {
    const jobs: ScrapedJob[] = [];
    try {
      const urls = (await this.getJobUrls()).slice(0, maxJobs);
      console.log(
        `\n📥 [${this.config.name}] Scraping ${urls.length} jobs...\n`
      );
      for (const url of urls) {
        const job = await this.scrapeJobPage(url);
        if (job) {
          jobs.push(job);
        }
        await randomDelay(1500, 3000);
      }
    } catch (err) {
      console.error(`❌ [${this.config.name}] Fatal scraping error:`, err);
    }
    return jobs;
  }
}
