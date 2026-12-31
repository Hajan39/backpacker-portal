/**
 * RemoteOK API source.
 *
 * API terms (the `legal` field of the first element of the response; summary,
 * not a verbatim copy): using the feed requires linking back to the job's
 * RemoteOK URL and mentioning Remote OK as the source. The job's `url` is
 * stored as the apply link and the job is stored with source "remoteok". The
 * full notice is printed on every run so a change in the terms is visible.
 */
import {
  BOT_USER_AGENT,
  type FetchDeps,
  fetchWithRetry,
} from "../../shared/http.ts";
import { hasAccommodation } from "../../shared/parsing-utils.ts";
import {
  readableDescription,
  readableText,
} from "../../shared/readable-text.ts";
import type { ScrapedJob, SourceBatch } from "../../shared/types.ts";

const API_URL = "https://remoteok.com/api";

// Tags we consider travel/nomad-friendly
const RELEVANT_TAGS = new Set([
  "digital-nomad",
  "nomad",
  "travel",
  "worldwide",
  "anywhere",
  "remote",
  "distributed",
  "work-anywhere",
]);

export type RemoteOKJob = {
  id: string;
  date: string;
  company: string;
  position: string;
  tags: string[];
  description: string;
  location: string;
  url: string;
  salary_min?: number;
  salary_max?: number;
  salary?: string;
  legal?: string;
};

function salaryText(item: RemoteOKJob): string | null {
  if (item.salary) {
    return item.salary;
  }
  if (!item.salary_min) {
    return null;
  }
  return item.salary_max
    ? `$${item.salary_min}–$${item.salary_max}/yr`
    : `from $${item.salary_min}/yr`;
}

function employmentType(tags: string[]): string | null {
  if (tags.includes("part-time")) {
    return "PART_TIME";
  }
  return tags.includes("full-time") ? "FULL_TIME" : null;
}

export function toScrapedJob(item: RemoteOKJob): ScrapedJob | null {
  const tags = (item.tags ?? []).map((t) =>
    t.toLowerCase().replace(/\s+/g, "-")
  );
  if (!(item.position?.trim() && tags.some((t) => RELEVANT_TAGS.has(t)))) {
    return null;
  }
  // The feed sends HTML, often with letters outside ASCII broken.
  const description = readableDescription(item.description ?? "");
  // The feed sends 0 for "not stated".
  const amount = item.salary_min || null;
  return {
    externalId: `remoteok-${item.id}`,
    title: readableText(item.position),
    company: readableText(item.company ?? ""),
    location: readableText(item.location || "Remote / Worldwide"),
    description,
    salaryText: salaryText(item),
    salaryAmount: amount,
    salaryCurrency: amount ? "USD" : null,
    salaryFrequency: amount ? "yearly" : null,
    category: "remote",
    duration: "permanent",
    employmentType: employmentType(tags),
    accommodation: hasAccommodation(description),
    sourceUrl: item.url,
    postedDate: item.date ? item.date.split("T")[0] : null,
    tags: tags.slice(0, 10),
  };
}

export async function fetchRemoteOKJobs(
  deps: FetchDeps = {}
): Promise<SourceBatch> {
  console.log("  🔍 RemoteOK — fetching remote jobs...");
  const batch: SourceBatch = {
    source: "remoteok",
    jobs: [],
    fetched: 0,
    skipped: 0,
    errors: [],
  };

  try {
    const res = await fetchWithRetry(
      API_URL,
      { headers: { "User-Agent": BOT_USER_AGENT } },
      deps
    );
    if (!res.ok) {
      batch.errors.push(`HTTP ${res.status}; source skipped`);
      return batch;
    }
    const raw = (await res.json()) as RemoteOKJob[];
    const legal = raw.find((item) => item.legal)?.legal;
    if (legal) {
      console.log(`  RemoteOK terms: ${legal}`);
    }
    const listings = raw.filter((item) => !item.legal && !!item.id);
    batch.fetched = listings.length;
    for (const item of listings) {
      const job = toScrapedJob(item);
      if (job) {
        batch.jobs.push(job);
      } else {
        batch.skipped += 1;
      }
    }
  } catch (error) {
    batch.errors.push(error instanceof Error ? error.message : String(error));
  }

  console.log(
    `  📦 RemoteOK: ${batch.jobs.length} relevant jobs of ${batch.fetched}`
  );
  return batch;
}
