/**
 * Adzuna API source.
 *
 * Adzuna's API terms require attribution and linking to the Adzuna-hosted
 * listing: `redirect_url` is stored as the apply link and the job is stored
 * with source "adzuna" so the UI can credit it.
 */
import {
  BOT_USER_AGENT,
  type FetchDeps,
  fetchWithRetry,
  isBlocked,
  sleepMs,
} from "../../shared/http.ts";
import {
  detectDuration,
  extractTags,
  hasAccommodation,
} from "../../shared/parsing-utils.ts";
import { detectCategory, isTravelJob } from "../../shared/relevance.ts";
import type { ScrapedJob, SourceBatch } from "../../shared/types.ts";

const BASE = "https://api.adzuna.com/v1/api/jobs";
// Adzuna's default limit is 25 requests per minute.
const REQUEST_INTERVAL_MS = 2500;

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

export type AdzunaJob = {
  id: string;
  title: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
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

const LABEL_CATEGORIES: [RegExp, string][] = [
  [/hospitality|catering/i, "hospitality"],
  [/agri|farm/i, "agriculture"],
  [/travel|tourism/i, "tourism"],
  [/retail|sales/i, "retail"],
  [/teach|educat/i, "education"],
  [/construct/i, "construction"],
  [/health|nursing/i, "healthcare"],
];

function categoryFor(job: AdzunaJob): string {
  const fromText = detectCategory(job.title, job.description);
  if (fromText !== "other") {
    return fromText;
  }
  const label = job.category?.label ?? "";
  return LABEL_CATEGORIES.find(([re]) => re.test(label))?.[1] ?? "other";
}

function employmentType(contractTime?: string): string | null {
  if (contractTime === "part_time") {
    return "PART_TIME";
  }
  return contractTime === "full_time" ? "FULL_TIME" : null;
}

function durationFor(job: AdzunaJob): string {
  if (job.contract_type === "permanent") {
    return "permanent";
  }
  const fromText = detectDuration(job.description);
  if (fromText === "permanent" && job.contract_type === "contract") {
    return "3-6 months";
  }
  return fromText;
}

/** Contract, temporary and part-time listings first, permanent ones last. */
function preference(job: AdzunaJob): number {
  if (job.contract_type === "permanent") {
    return 2;
  }
  const shortTerm =
    job.contract_type === "contract" ||
    job.contract_type === "temporary" ||
    job.contract_time === "part_time";
  return shortTerm ? 0 : 1;
}

export function toScrapedJob(
  r: AdzunaJob,
  country: { code: string; currency: string; location: string }
): ScrapedJob | null {
  const salaryFrequency = r.salary_min ? "yearly" : null;
  const relevant = isTravelJob({
    title: r.title,
    description: r.description,
    contractType:
      r.contract_type ?? (r.contract_time === "part_time" ? "part_time" : null),
    salaryFrequency,
  });
  if (!(relevant && r.title?.trim())) {
    return null;
  }
  const currency = r.currency ?? country.currency;
  return {
    externalId: `adzuna-${country.code}-${r.id}`,
    title: r.title,
    company: r.company?.display_name ?? "",
    location: r.location?.display_name || country.location,
    description: r.description.slice(0, 10_000),
    salaryText: r.salary_min
      ? `${r.salary_min}–${r.salary_max ?? r.salary_min} ${currency}`
      : null,
    salaryAmount: r.salary_min || null,
    salaryCurrency: r.salary_min ? currency : null,
    salaryFrequency,
    category: categoryFor(r),
    duration: durationFor(r),
    employmentType: employmentType(r.contract_time),
    accommodation: hasAccommodation(r.description),
    sourceUrl: r.redirect_url,
    postedDate: r.created ? r.created.split("T")[0] : null,
    tags: extractTags(r.title, r.description),
  };
}

async function searchAdzuna(
  credentials: { appId: string; appKey: string },
  countryCode: string,
  keyword: string,
  deps: FetchDeps
): Promise<Response> {
  const params = new URLSearchParams({
    app_id: credentials.appId,
    app_key: credentials.appKey,
    what: keyword,
    results_per_page: "50",
    sort_by: "date",
  });
  return await fetchWithRetry(
    `${BASE}/${countryCode}/search/1?${params}`,
    { headers: { Accept: "application/json", "User-Agent": BOT_USER_AGENT } },
    deps
  );
}

/** Add one search's results to the batch, short-term listings first. */
function collect(
  batch: SourceBatch,
  results: AdzunaJob[],
  country: (typeof COUNTRIES)[number],
  seen: Set<string>,
  maxPerKeyword: number
): void {
  batch.fetched += results.length;
  let added = 0;
  for (const r of [...results].sort((a, b) => preference(a) - preference(b))) {
    const externalId = `adzuna-${country.code}-${r.id}`;
    const job =
      added < maxPerKeyword && !seen.has(externalId)
        ? toScrapedJob(r, country)
        : null;
    seen.add(externalId);
    if (job) {
      batch.jobs.push(job);
      added += 1;
    } else {
      batch.skipped += 1;
    }
  }
}

export async function fetchAdzunaJobs(
  maxPerKeyword = 50,
  deps: FetchDeps = {}
): Promise<SourceBatch> {
  const batch: SourceBatch = {
    source: "adzuna",
    jobs: [],
    fetched: 0,
    skipped: 0,
    errors: [],
  };
  const appId = process.env.ADZUNA_APP_ID ?? "";
  const appKey = process.env.ADZUNA_APP_KEY ?? "";
  if (!(appId && appKey)) {
    batch.errors.push("ADZUNA_APP_ID and ADZUNA_APP_KEY are required");
    return batch;
  }

  const sleep = deps.sleep ?? sleepMs;
  const seen = new Set<string>();

  for (const country of COUNTRIES) {
    for (const keyword of KEYWORDS) {
      const label = `${country.code}/"${keyword}"`;
      console.log(`  🔍 Adzuna ${label}`);
      try {
        const res = await searchAdzuna(
          { appId, appKey },
          country.code,
          keyword,
          deps
        );
        if (res.ok) {
          const data = (await res.json()) as AdzunaResponse;
          collect(batch, data.results ?? [], country, seen, maxPerKeyword);
        } else {
          batch.errors.push(`${label}: HTTP ${res.status}`);
          if (isBlocked(res.status)) {
            batch.errors.push("Adzuna refused the request; source skipped");
            return batch;
          }
        }
      } catch (error) {
        batch.errors.push(
          `${label}: ${error instanceof Error ? error.message : String(error)}`
        );
      }

      await sleep(REQUEST_INTERVAL_MS);
    }
  }

  console.log(`  📦 Adzuna: ${batch.jobs.length} relevant unique jobs`);
  return batch;
}
