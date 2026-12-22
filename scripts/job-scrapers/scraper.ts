import type { Browser, Page } from "playwright";
import { createBrowser } from "../shared/browser-utils.ts";
import { isBlocked } from "../shared/http.ts";
import {
  cleanJobText,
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
import type { SiteConfig } from "./types.ts";

export class BlockedError extends Error {}

export class GenericJobScraper {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private readonly config: SiteConfig;

  constructor(config: SiteConfig) {
    this.config = config;
  }

  async init(): Promise<void> {
    console.log(`🚀 [${this.config.name}] Initializing browser...`);
    const instance = await createBrowser({
      locale: this.config.locale,
      timezone: this.config.timezoneId,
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
      await this.open(pageUrl, 60_000);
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

  /** `null` when the page has no usable title; throws on errors. */
  async scrapeJobPage(url: string): Promise<ScrapedJob | null> {
    if (!this.page) {
      throw new Error("Browser not initialized");
    }

    console.log(`  📄 Scraping: ${url}`);
    await this.open(url, 30_000);
    await randomDelay(800, 1800);

    const jobData = (await this.page.evaluate(`
        (function() {
          // Remove non-content nodes so text extraction never captures cookie
          // banners, navigation, language switchers or tracking scripts.
          var junkSelectors = [
            "script", "style", "noscript", "iframe", "svg",
            "nav", "header", "footer", "aside",
            "[role='navigation']", "[role='banner']", "[role='contentinfo']",
            "[class*='cookie']", "[id*='cookie']",
            "[class*='consent']", "[id*='consent']",
            "[class*='cmplz']", "[id*='cmplz']",
            "[class*='gdpr']", "[class*='language-switch']", "[class*='lang-switch']"
          ];
          for (var s = 0; s < junkSelectors.length; s++) {
            var nodes = document.querySelectorAll(junkSelectors[s]);
            for (var n = 0; n < nodes.length; n++) {
              if (nodes[n] && nodes[n].parentNode) nodes[n].parentNode.removeChild(nodes[n]);
            }
          }

          function getText(selector) {
            var el = document.querySelector(selector);
            return el && el.textContent ? el.textContent.trim() : "";
          }

          var title = "", company = "", location = "", description = "", salaryText = "", postedDate = "";

          var metaTitle = document.querySelector('meta[property="og:title"]');
          var ogTitle = metaTitle ? metaTitle.getAttribute("content") || "" : "";

          // Title: try headings then meta
          var titleSelectors = ["h1", ".job-title", ".position-title", '[itemprop="title"]', "h2.title", ".listing-title"];
          for (var i = 0; i < titleSelectors.length; i++) {
            var t = getText(titleSelectors[i]);
            if (t && t.length > 2 && t.length < 250) { title = t; break; }
          }
          if (!title) title = ogTitle.replace(/\\s+[-|]\\s+[^-|]*$/, "").trim();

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

          return { title, titleCandidates: [ogTitle, document.title], company, location, description, salaryText, postedDate };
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
      console.log(`  ⚠️  No title found at ${url}`);
      return null;
    }

    const title = pickFullTitle(jobData.title, jobData.titleCandidates);
    const description = cleanJobText(jobData.description, title);
    // Only the salary field: numbers elsewhere on the page are not pay.
    const salary = parseSalary(jobData.salaryText, this.config.defaultCurrency);
    const combinedText = `${title} ${description}`;

    return {
      externalId: makeExternalId(
        url,
        title,
        this.config.idRegex,
        this.config.idPrefix
      ),
      title,
      company: jobData.company,
      location: jobData.location || this.config.defaultLocation,
      description:
        description || [title, jobData.company].filter(Boolean).join(", "),
      salaryText: salary.rawText,
      salaryAmount: salary.amount,
      salaryCurrency: salary.currency,
      salaryFrequency: salary.frequency,
      category: detectCategory(title, description),
      duration: detectDuration(combinedText),
      employmentType: detectEmploymentType(combinedText),
      accommodation: hasAccommodation(description),
      sourceUrl: url,
      postedDate: jobData.postedDate || null,
      tags: extractTags(title, description),
    };
  }

  async scrapeAll(maxJobs = 50): Promise<SourceBatch> {
    const batch: SourceBatch = {
      source: this.config.source,
      jobs: [],
      fetched: 0,
      skipped: 0,
      errors: [],
    };
    try {
      const urls = (await this.getJobUrls()).slice(0, maxJobs);
      batch.fetched = urls.length;
      console.log(
        `\n📥 [${this.config.name}] Scraping ${urls.length} jobs...\n`
      );
      for (const url of urls) {
        try {
          const job = await this.scrapeJobPage(url);
          if (job) {
            batch.jobs.push(job);
          } else {
            console.log(`  ⚠️  No title found at ${url}`);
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
      console.error(`❌ [${this.config.name}] ${message}`);
    }
    return batch;
  }
}
