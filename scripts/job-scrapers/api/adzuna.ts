import {
  CATEGORY_MAPPING,
  DURATION_MAPPING,
  type ScrapedJob,
} from "../../shared/types.ts";

const APP_ID = process.env.ADZUNA_APP_ID ?? "";
const APP_KEY = process.env.ADZUNA_APP_KEY ?? "";

const BASE = "https://api.adzuna.com/v1/api/jobs";

// Countries most relevant for backpacker/working-holiday travel
const COUNTRIES: Array<{ code: string; currency: string; location: string }> = [
  { code: "gb", currency: "GBP", location: "UK" },
  { code: "us", currency: "USD", location: "USA" },
  { code: "au", currency: "AUD", location: "Australia" },
  { code: "nz", currency: "NZD", location: "New Zealand" },
  { code: "ca", currency: "CAD", location: "Canada" },
  { code: "za", currency: "ZAR", location: "South Africa" },
];

// Focused keywords that yield traveler-relevant jobs
const KEYWORDS = [
  "seasonal work",
  "backpacker",
  "working holiday",
  "farm work",
  "fruit picking",
  "ski resort",
];

// Jobs must contain at least one of these in title+description to be imported
const BACKPACKER_KEYWORDS = [
  "seasonal",
  "backpacker",
  "working holiday",
  "farm work",
  "farm job",
  "fruit picking",
  "harvest",
  "orchard",
  "vineyard",
  "winery",
  "ski resort",
  "ski season",
  "snowboard",
  "hostel",
  "lodge",
  "outdoor",
  "adventure",
  "national park",
  "conservation",
  "camp counselor",
  "summer camp",
  "working visa",
  "work and travel",
  "travel job",
  "nomad",
  "agriculture",
  "fruit picker",
];

function isRelevantToBackpackers(title: string, description: string): boolean {
  const combined = `${title} ${description}`.toLowerCase();
  return BACKPACKER_KEYWORDS.some((kw) => combined.includes(kw));
}

type AdzunaJob = {
  id: string;
  title: string;
  company: { display_name: string };
  location: { display_name: string };
  description: string;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  redirect_url: string;
  created: string;
  contract_time?: string;
  contract_type?: string;
  category?: { label: string };
};

type AdzunaResponse = {
  results: AdzunaJob[];
  count: number;
};

function detectCategory(
  adzunaCategory: string | undefined,
  text: string
): string {
  if (adzunaCategory) {
    const label = adzunaCategory.toLowerCase();
    if (label.includes("hospitality") || label.includes("catering")) {
      return "hospitality";
    }
    if (label.includes("agri") || label.includes("farm")) {
      return "agriculture";
    }
    if (label.includes("travel") || label.includes("tourism")) {
      return "tourism";
    }
    if (label.includes("retail") || label.includes("sales")) {
      return "retail";
    }
    if (label.includes("teach") || label.includes("educat")) {
      return "education";
    }
    if (label.includes("construct") || label.includes("build")) {
      return "construction";
    }
    if (label.includes("health") || label.includes("care")) {
      return "healthcare";
    }
    if (
      label.includes("it ") ||
      label.includes("software") ||
      label.includes("tech")
    ) {
      return "remote";
    }
  }
  const lower = text.toLowerCase();
  for (const [keyword, category] of Object.entries(CATEGORY_MAPPING)) {
    if (lower.includes(keyword)) {
      return category;
    }
  }
  return "OTHER";
}

function detectDuration(
  contractTime?: string,
  contractType?: string,
  text?: string
): string {
  if (contractTime === "part_time") {
    return "PART_TIME";
  }
  if (contractType === "permanent") {
    return "permanent";
  }
  if (contractTime === "full_time" && contractType === "permanent") {
    return "permanent";
  }
  if (text) {
    const lower = text.toLowerCase();
    for (const [keyword, duration] of Object.entries(DURATION_MAPPING)) {
      if (lower.includes(keyword)) {
        return duration;
      }
    }
  }
  return contractTime === "full_time" ? "FULL_TIME" : "FULL_TIME";
}

function hasAccommodation(text: string): boolean {
  return [
    "accommodation provided",
    "accommodation included",
    "free accommodation",
    "staff accommodation",
    "live-in",
    "housing provided",
    "room included",
  ].some((kw) => text.toLowerCase().includes(kw));
}

function extractTags(
  title: string,
  description: string,
  keyword: string
): string[] {
  const tags: Set<string> = new Set();
  const combined = `${title} ${description} ${keyword}`.toLowerCase();
  for (const kw of [
    "seasonal",
    "backpacker",
    "working-holiday",
    "farm",
    "hostel",
    "hotel",
    "ski",
    "outdoor",
    "adventure",
    "fruit-picking",
    "vineyard",
    "remote",
    "accommodation",
    "visa",
    "part-time",
    "full-time",
  ]) {
    if (combined.includes(kw.replace(/-/g, " "))) {
      tags.add(kw);
    }
  }
  return Array.from(tags).slice(0, 10);
}

async function searchAdzuna(
  countryCode: string,
  keyword: string
): Promise<AdzunaJob[]> {
  const params = new URLSearchParams({
    app_id: APP_ID,
    app_key: APP_KEY,
    what: keyword,
    results_per_page: "50",
    sort_by: "date",
  });
  const url = `${BASE}/${countryCode}/search/1?${params}`;

  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    console.warn(
      `  ⚠️  Adzuna ${countryCode}/"${keyword}" → HTTP ${res.status}`
    );
    return [];
  }

  const data = (await res.json()) as AdzunaResponse;
  return data.results ?? [];
}

export async function fetchAdzunaJobs(
  maxPerKeyword = 50
): Promise<ScrapedJob[]> {
  if (!(APP_ID && APP_KEY)) {
    console.error("❌ ADZUNA_APP_ID and ADZUNA_APP_KEY are required");
    return [];
  }

  const seen = new Set<string>();
  const jobs: ScrapedJob[] = [];

  for (const { code, currency, location } of COUNTRIES) {
    for (const keyword of KEYWORDS) {
      console.log(`  🔍 Adzuna ${code.toUpperCase()} — "${keyword}"`);

      const results = await searchAdzuna(code, keyword);
      let added = 0;

      for (const r of results) {
        if (added >= maxPerKeyword) {
          break;
        }
        const externalId = `adzuna-${code}-${r.id}`;
        if (seen.has(externalId)) {
          continue;
        }
        seen.add(externalId);

        if (!isRelevantToBackpackers(r.title, r.description)) {
          continue;
        }

        const combinedText = `${r.title} ${r.description}`;
        jobs.push({
          externalId,
          title: r.title,
          company: r.company.display_name || "Unknown",
          location: r.location.display_name || location,
          description: r.description.slice(0, 10_000),
          salaryText:
            r.salary_min != null
              ? `${r.salary_min}–${r.salary_max ?? r.salary_min} ${r.currency ?? currency}`
              : null,
          salaryAmount: r.salary_min ?? null,
          salaryCurrency:
            r.currency ?? (r.salary_min != null ? currency : null),
          salaryFrequency: r.salary_min != null ? "yearly" : null,
          category: detectCategory(r.category?.label, combinedText),
          duration: detectDuration(
            r.contract_time,
            r.contract_type,
            r.description
          ),
          accommodation: hasAccommodation(r.description),
          sourceUrl: r.redirect_url,
          postedDate: r.created ? r.created.split("T")[0] : null,
          tags: extractTags(r.title, r.description, keyword),
        });
        added++;
      }

      // Be polite to the API — small delay between calls
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  console.log(`  📦 Adzuna: ${jobs.length} unique jobs fetched`);
  return jobs;
}
