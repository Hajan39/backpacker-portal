/**
 * BackpackerBoard.co.nz Job Scraper
 *
 * Uses Playwright to scrape job listings from BackpackerBoard
 * and converts them to our job format.
 */

import type { Browser, Page } from "playwright";
import { createBrowser } from "../shared/browser-utils.ts";
import { isBlocked } from "../shared/http.ts";
import {
  detectDuration,
  detectEmploymentType,
  extractTags,
  hasAccommodation,
  makeExternalId,
  parseSalary,
  pickFullTitle,
  randomDelay,
} from "../shared/parsing-utils.ts";
import { detectCategory } from "../shared/relevance.ts";
import type { ScrapedJob, SourceBatch } from "../shared/types.ts";

const JOB_ID_REGEX = /job_id=(\d+)/;

const BASE_URL = "https://www.backpackerboard.co.nz";
const JOB_LISTINGS_URL = `${BASE_URL}/work_jobs/job_listings.php`;

class BlockedError extends Error {}

/**
 * Main scraper class
 */
export class BackpackerBoardScraper {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async init(): Promise<void> {
    console.log("🚀 Initializing browser...");
    const instance = await createBrowser({
      locale: "en-NZ",
      timezone: "Pacific/Auckland",
    });
    this.browser = instance.browser;
    this.page = instance.page;
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  /** Open a page; a refusal or bot challenge ends the whole source. */
  private async open(url: string, timeout: number): Promise<void> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }
    const response = await this.page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout,
    });
    const status = response?.status() ?? 0;
    if (isBlocked(status, await this.page.title())) {
      throw new BlockedError(
        `blocked by source (HTTP ${status}) at ${url}; source skipped`
      );
    }
    if (status >= 400) {
      throw new Error(`HTTP ${status}`);
    }
  }

  async navigateToListings(): Promise<void> {
    console.log("📍 Navigating to job listings...");
    await this.open(JOB_LISTINGS_URL, 60_000);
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
   * Scrape a single job page. `null` when it has no title; throws on errors.
   */
  async scrapeJobPage(url: string): Promise<ScrapedJob | null> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    console.log(`  📄 Scraping: ${url}`);
    await this.open(url, 30_000);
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
                // SVG elements expose className as an object, not a string.
                var className = String(el.getAttribute("class") || "").toLowerCase();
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

          var metaTitle = document.querySelector('meta[property="og:title"]');

          return {
            title: title,
            titleCandidates: [metaTitle ? metaTitle.getAttribute("content") || "" : "", document.title, getText(".job-title")],
            company: company,
            location: location,
            description: description,
            salaryText: salaryText,
            postedDate: postedDate
          };
        })()
      `)) as {
      title: string;
      titleCandidates: string[];
      company: string;
      location: string;
      description: string;
      salaryText: string;
      postedDate: string;
    };

    if (!jobData.title) {
      return null;
    }

    const title = pickFullTitle(jobData.title, jobData.titleCandidates);
    // Only the salary field: numbers elsewhere on the page are not pay.
    const salary = parseSalary(jobData.salaryText, "NZD");
    const combinedText = `${title} ${jobData.description}`;

    const scrapedJob: ScrapedJob = {
      externalId: makeExternalId(url, title, JOB_ID_REGEX, "bb-"),
      title,
      company: jobData.company,
      location: jobData.location || "New Zealand",
      description:
        jobData.description || `Job listing from BackpackerBoard: ${title}`,
      salaryText: salary.rawText,
      salaryAmount: salary.amount,
      salaryCurrency: salary.currency,
      salaryFrequency: salary.frequency,
      category: detectCategory(title, jobData.description),
      duration: detectDuration(combinedText),
      employmentType: detectEmploymentType(combinedText),
      accommodation: hasAccommodation(jobData.description),
      sourceUrl: url,
      postedDate: jobData.postedDate || null,
      tags: extractTags(title, jobData.description),
    };

    console.log(`  ✅ Scraped: "${scrapedJob.title}" at ${scrapedJob.company}`);
    return scrapedJob;
  }

  /**
   * Scrape all jobs from the listing pages
   */
  async scrapeAllJobs(maxJobs = 50): Promise<SourceBatch> {
    const batch: SourceBatch = {
      source: "backpackerboard",
      jobs: [],
      fetched: 0,
      skipped: 0,
      errors: [],
    };

    try {
      await this.navigateToListings();
      const urls = (await this.getJobUrls()).slice(0, maxJobs);
      batch.fetched = urls.length;
      console.log(`\n📥 Scraping ${urls.length} jobs...\n`);

      for (const url of urls) {
        try {
          const job = await this.scrapeJobPage(url);
          if (job) {
            batch.jobs.push(job);
          } else {
            console.log(`  ⚠️ Could not extract title from ${url}`);
            batch.skipped += 1;
          }
        } catch (error) {
          if (error instanceof BlockedError) {
            throw error;
          }
          batch.errors.push(
            `${url}: ${error instanceof Error ? error.message : String(error)}`
          );
        }
        await randomDelay(1500, 3000);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      batch.errors.push(message);
      console.error(`❌ ${message}`);
    }

    return batch;
  }
}
