/**
 * BackpackerBoard.co.nz Job Scraper
 *
 * Uses Playwright to scrape job listings from BackpackerBoard
 * and converts them to our job format.
 */

import { type Browser, chromium, type Page } from "playwright";
import { CATEGORY_MAPPING, DURATION_MAPPING, type ScrapedJob } from "./types";

// Top-level regex constants for performance
const MONTH_REGEX = /(\d+)\s*month/;
const NZD_PATTERNS = [
  /\$\s*([\d,]+(?:\.\d{2})?)\s*(?:nzd?)?/i,
  /nz\$?\s*([\d,]+(?:\.\d{2})?)/i,
  /([\d,]+(?:\.\d{2})?)\s*(?:nzd|nz\$)/i,
];
const JOB_ID_REGEX = /job_id=(\d+)/;

const BASE_URL = "https://www.backpackerboard.co.nz";
const JOB_LISTINGS_URL = `${BASE_URL}/work_jobs/job_listings.php`;

// Utility to wait for random time to avoid detection
const randomDelay = (min = 500, max = 1500): Promise<void> => {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise((resolve) => setTimeout(resolve, delay));
};

/**
 * Detect category from text content
 */
function detectCategory(text: string): string {
  const lowerText = text.toLowerCase();

  for (const [keyword, category] of Object.entries(CATEGORY_MAPPING)) {
    if (lowerText.includes(keyword)) {
      return category;
    }
  }

  return "OTHER";
}

/**
 * Detect duration from text content
 */
function detectDuration(text: string): string {
  const lowerText = text.toLowerCase();

  for (const [keyword, duration] of Object.entries(DURATION_MAPPING)) {
    if (lowerText.includes(keyword)) {
      return duration;
    }
  }

  // Default based on months mentioned
  if (lowerText.includes("month")) {
    const match = lowerText.match(MONTH_REGEX);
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

/**
 * Parse salary information from text
 */
function parseSalary(text: string): {
  amount: number | null;
  currency: string | null;
  frequency: string | null;
  rawText: string | null;
} {
  if (!text) {
    return { amount: null, currency: null, frequency: null, rawText: null };
  }

  const lowerText = text.toLowerCase();

  // NZD patterns
  const nzdPatterns = NZD_PATTERNS;

  let amount: number | null = null;
  const currency: string | null = "NZD";

  for (const pattern of nzdPatterns) {
    const match = text.match(pattern);
    if (match) {
      amount = Number.parseFloat(match[1].replace(/,/g, ""));
      break;
    }
  }

  // Detect frequency
  let frequency: string | null = "hourly";
  if (
    lowerText.includes("/hr") ||
    lowerText.includes("per hour") ||
    lowerText.includes("hourly")
  ) {
    frequency = "hourly";
  } else if (
    lowerText.includes("/day") ||
    lowerText.includes("per day") ||
    lowerText.includes("daily")
  ) {
    frequency = "daily";
  } else if (
    lowerText.includes("/week") ||
    lowerText.includes("per week") ||
    lowerText.includes("weekly")
  ) {
    frequency = "weekly";
  } else if (
    lowerText.includes("/month") ||
    lowerText.includes("per month") ||
    lowerText.includes("monthly")
  ) {
    frequency = "monthly";
  } else if (
    lowerText.includes("/year") ||
    lowerText.includes("per annum") ||
    lowerText.includes("annually")
  ) {
    frequency = "yearly";
  }

  return {
    amount,
    currency: amount ? currency : null,
    frequency: amount ? frequency : null,
    rawText: text,
  };
}

/**
 * Check if accommodation is included
 */
function hasAccommodation(text: string): boolean {
  const lowerText = text.toLowerCase();
  const accommodationKeywords = [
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
  ];

  return accommodationKeywords.some((keyword) => lowerText.includes(keyword));
}

/**
 * Extract tags from job content
 */
function extractTags(title: string, description: string): string[] {
  const tags: Set<string> = new Set();
  const combinedText = `${title} ${description}`.toLowerCase();

  // Common job-related tags
  const tagKeywords = [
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
    "city",
    "countryside",
    "vineyard",
    "winery",
    "experience required",
    "no experience",
    "training provided",
    "immediate start",
    "asap",
    "flexible",
    "part-time",
    "full-time",
  ];

  for (const keyword of tagKeywords) {
    if (combinedText.includes(keyword)) {
      tags.add(keyword.replace(/\s+/g, "-"));
    }
  }

  return Array.from(tags).slice(0, 10); // Max 10 tags
}

/**
 * Generate unique external ID from job URL or content
 */
function generateExternalId(url: string, title: string): string {
  // Try to extract ID from URL
  const urlMatch = url.match(JOB_ID_REGEX);
  if (urlMatch) {
    return `bb-${urlMatch[1]}`;
  }

  // Fallback: hash from title and URL
  const hash = Buffer.from(`${title}-${url}`).toString("base64").slice(0, 12);
  return `bb-${hash}`;
}

/**
 * Main scraper class
 */
export class BackpackerBoardScraper {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async init(): Promise<void> {
    console.log("🚀 Initializing browser...");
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
      locale: "en-NZ",
      timezoneId: "Pacific/Auckland",
    });

    this.page = await context.newPage();

    // Block unnecessary resources to speed up
    await this.page.route("**/*.{png,jpg,jpeg,gif,svg,woff,woff2}", (route) =>
      route.abort()
    );
    await this.page.route("**/analytics**", (route) => route.abort());
    await this.page.route("**/tracking**", (route) => route.abort());
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  /**
   * Navigate to job listings and handle Cloudflare
   */
  async navigateToListings(): Promise<void> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    console.log("📍 Navigating to job listings...");
    await this.page.goto(JOB_LISTINGS_URL, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });

    // Wait for Cloudflare challenge if present
    try {
      await this.page.waitForSelector('body:not(:has-text("Just a moment"))', {
        timeout: 30_000,
      });
    } catch {
      console.log("⏳ Waiting for Cloudflare challenge...");
      await this.page.waitForTimeout(10_000);
    }

    // Additional wait for content to load
    await randomDelay(2000, 4000);
  }

  /**
   * Get all job listing URLs from the current page
   */
  async getJobUrls(): Promise<string[]> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    console.log("🔍 Extracting job URLs...");

    // Wait for job listings to appear
    await this.page
      .waitForSelector(
        'a[href*="job_view.php"], a[href*="job_id"], .job-listing a, .listing a',
        {
          timeout: 30_000,
        }
      )
      .catch(() => {
        console.log(
          "⚠️ Could not find typical job selectors, trying broader search..."
        );
      });

    const urls = (await this.page.evaluate(`
      (function() {
        var links = [];
        var selectors = [
          'a[href*="job_view.php"]',
          'a[href*="job_id"]',
          ".job-listing a",
          ".listing a",
          'table a[href*="job"]',
          ".jobs a",
          'a[href*="/work_jobs/"]'
        ];

        for (var i = 0; i < selectors.length; i++) {
          var elements = document.querySelectorAll(selectors[i]);
          for (var j = 0; j < elements.length; j++) {
            var href = elements[j].href;
            if (href && links.indexOf(href) === -1 && href.indexOf("job") >= 0) {
              links.push(href);
            }
          }
        }

        return links;
      })()
    `)) as string[];

    console.log(`📋 Found ${urls.length} job URLs`);
    return urls;
  }

  /**
   * Scrape a single job page
   */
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
      await randomDelay(1000, 2000);

      // Use string-based evaluate to avoid tsx transformation issues
      const jobData = (await this.page.evaluate(`
        (function() {
          function getText(selector) {
            var el = document.querySelector(selector);
            return el && el.textContent ? el.textContent.trim() : "";
          }

          var title = "";
          var company = "";
          var location = "";
          var description = "";
          var salaryText = "";
          var postedDate = "";

          // Title extraction
          var titleSelectors = ["h1", ".job-title", ".title", "h2"];
          for (var i = 0; i < titleSelectors.length; i++) {
            var text = getText(titleSelectors[i]);
            if (text && text.length > 5 && text.length < 200) {
              title = text;
              break;
            }
          }

          // Extract from tables
          var tables = document.querySelectorAll("table");
          for (var t = 0; t < tables.length; t++) {
            var rows = tables[t].querySelectorAll("tr");
            for (var r = 0; r < rows.length; r++) {
              var cells = rows[r].querySelectorAll("td, th");
              if (cells.length >= 2) {
                var label = (cells[0].textContent || "").toLowerCase().trim();
                var value = (cells[1].textContent || "").trim();

                if (label.indexOf("title") >= 0 || label.indexOf("position") >= 0) {
                  title = title || value;
                } else if (label.indexOf("company") >= 0 || label.indexOf("employer") >= 0 || label.indexOf("business") >= 0) {
                  company = value;
                } else if (label.indexOf("location") >= 0 || label.indexOf("area") >= 0 || label.indexOf("region") >= 0) {
                  location = value;
                } else if (label.indexOf("salary") >= 0 || label.indexOf("pay") >= 0 || label.indexOf("wage") >= 0 || label.indexOf("rate") >= 0) {
                  salaryText = value;
                } else if (label.indexOf("date") >= 0 || label.indexOf("posted") >= 0) {
                  postedDate = value;
                }
              }
            }
          }

          // Description
          var descSelectors = [".job-description", ".description", ".content", ".job-content", "article", ".main-content", "#jobtext", ".jobtext", "#job_description", ".job_description", ".post-content", ".entry-content"];
          for (var d = 0; d < descSelectors.length; d++) {
            var descText = getText(descSelectors[d]);
            if (descText && descText.length > 50) {
              description = descText;
              break;
            }
          }

          // Fallback: try main/section without body (to avoid cookie banners/nav)
          if (!description) {
            var mainEl = document.querySelector("main, #content, #main, section.content");
            if (mainEl) {
              // Remove boilerplate child elements before extracting text
              var boilerplateTags = ["nav", "header", "footer", "aside", "script", "style", "noscript"];
              var boilerplateClasses = ["cookie", "consent", "gdpr", "banner", "navigation", "breadcrumb", "sidebar", "widget"];
              var allEls = mainEl.querySelectorAll("*");
              for (var be = 0; be < allEls.length; be++) {
                var el = allEls[be];
                var tagName = el.tagName.toLowerCase();
                var className = (el.className || "").toLowerCase();
                var elId = (el.id || "").toLowerCase();
                var isBoilerplate = boilerplateTags.indexOf(tagName) >= 0;
                if (!isBoilerplate) {
                  for (var bc = 0; bc < boilerplateClasses.length; bc++) {
                    if (className.indexOf(boilerplateClasses[bc]) >= 0 || elId.indexOf(boilerplateClasses[bc]) >= 0) {
                      isBoilerplate = true;
                      break;
                    }
                  }
                }
                if (isBoilerplate && el.parentNode) {
                  el.parentNode.removeChild(el);
                }
              }
              var mainText = mainEl.textContent ? mainEl.textContent.trim() : "";
              if (mainText.length > 50) {
                description = mainText.slice(0, 5000);
              }
            }
          }

          // Strip leading cookie/consent banner text if present
          var cookiePattern = /^(got it[!.]?|we use cookies|cookie (notice|policy|consent|banner)|this (site|website) uses cookies)[^.]*./i;
          while (cookiePattern.test(description)) {
            description = description.replace(cookiePattern, "").trim();
          }
          // If description is still mostly boilerplate (>30% cookie/nav keywords in first 200 chars), discard it
          var preview = description.slice(0, 200).toLowerCase();
          var boilerplateHits = (preview.match(/\b(cookie|consent|gdpr|privacy policy|terms of (use|service)|accept|decline|close|menu|navigation|home|about|contact|login|sign in|register)\b/g) || []).length;
          if (boilerplateHits > 5) {
            description = "";
          }

          // Clean description
          description = description.replace(/\\s+/g, " ").replace(/\\n+/g, "\\n").trim();

          return {
            title: title,
            company: company,
            location: location,
            description: description,
            salaryText: salaryText,
            postedDate: postedDate,
            pageText: document.body.textContent || ""
          };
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
        console.log(`  ⚠️ Could not extract title from ${url}`);
        return null;
      }

      // Process extracted data
      const salary = parseSalary(jobData.salaryText || jobData.pageText);
      const category = detectCategory(
        `${jobData.title} ${jobData.description}`
      );
      const duration = detectDuration(
        `${jobData.title} ${jobData.description}`
      );
      const accommodation = hasAccommodation(
        jobData.description || jobData.pageText
      );
      const tags = extractTags(jobData.title, jobData.description);

      const scrapedJob: ScrapedJob = {
        externalId: generateExternalId(url, jobData.title),
        title: jobData.title,
        company: jobData.company || "Unknown Company",
        location: jobData.location || "New Zealand",
        description:
          jobData.description ||
          `Job listing from BackpackerBoard: ${jobData.title}`,
        salaryText: salary.rawText,
        salaryAmount: salary.amount,
        salaryCurrency: salary.currency,
        salaryFrequency: salary.frequency,
        category,
        duration,
        accommodation,
        sourceUrl: url,
        postedDate: jobData.postedDate || null,
        tags,
      };

      console.log(
        `  ✅ Scraped: "${scrapedJob.title}" at ${scrapedJob.company}`
      );
      return scrapedJob;
    } catch (error) {
      console.error(`  ❌ Error scraping ${url}:`, error);
      return null;
    }
  }

  /**
   * Scrape all jobs from the listing pages
   */
  async scrapeAllJobs(maxJobs = 50): Promise<ScrapedJob[]> {
    const jobs: ScrapedJob[] = [];

    try {
      await this.navigateToListings();
      const urls = await this.getJobUrls();

      const urlsToScrape = urls.slice(0, maxJobs);
      console.log(`\n📥 Scraping ${urlsToScrape.length} jobs...\n`);

      for (const url of urlsToScrape) {
        const job = await this.scrapeJobPage(url);
        if (job) {
          jobs.push(job);
        }
        await randomDelay(1500, 3000);
      }
    } catch (error) {
      console.error("❌ Error during scraping:", error);
    }

    return jobs;
  }
}
