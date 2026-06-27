import { CATEGORY_MAPPING, type ScrapedJob } from "../../shared/types.ts";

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

type RemoteOKJob = {
  id: string;
  epoch: number;
  date: string;
  company: string;
  company_logo: string;
  position: string;
  tags: string[];
  description: string;
  location: string;
  url: string;
  apply_url?: string;
  salary_min?: number;
  salary_max?: number;
  salary?: string;
  legal?: string;
};

function detectCategory(
  position: string,
  tags: string[],
  description: string
): string {
  const lower = `${position} ${tags.join(" ")} ${description}`.toLowerCase();
  for (const [keyword, category] of Object.entries(CATEGORY_MAPPING)) {
    if (lower.includes(keyword)) {
      return category;
    }
  }
  return "remote";
}

function hasAccommodation(text: string): boolean {
  return ["accommodation", "housing", "live-in", "room included"].some((kw) =>
    text.toLowerCase().includes(kw)
  );
}

function buildSalaryText(
  min?: number,
  max?: number,
  raw?: string
): string | null {
  if (raw) {
    return raw;
  }
  if (min != null && max != null) {
    return `$${min}–$${max}/yr`;
  }
  if (min != null) {
    return `from $${min}/yr`;
  }
  return null;
}

export async function fetchRemoteOKJobs(): Promise<ScrapedJob[]> {
  console.log("  🔍 RemoteOK — fetching remote jobs...");

  const res = await fetch(API_URL, {
    headers: {
      // RemoteOK requires a User-Agent header or it returns 403
      "User-Agent": "BackpackerPortal/1.0 (https://backpackerportal.cz)",
    },
  });

  if (!res.ok) {
    console.warn(`  ⚠️  RemoteOK → HTTP ${res.status}`);
    return [];
  }

  const raw = (await res.json()) as RemoteOKJob[];

  // First element is a metadata/legal object — skip it
  const listings = raw.filter(
    (item): item is RemoteOKJob => !item.legal && !!item.id
  );

  const jobs: ScrapedJob[] = [];

  for (const item of listings) {
    const tags = item.tags ?? [];

    // Only import if at least one relevant (nomad/travel/remote) tag is present
    const hasRelevantTag = tags.some((t) => RELEVANT_TAGS.has(t.toLowerCase()));
    if (!hasRelevantTag) {
      continue;
    }

    const description = item.description ?? "";
    const salaryText = buildSalaryText(
      item.salary_min,
      item.salary_max,
      item.salary
    );

    jobs.push({
      externalId: `remoteok-${item.id}`,
      title: item.position,
      company: item.company || "Unknown",
      location: item.location || "Remote / Worldwide",
      description: description.slice(0, 10_000),
      salaryText,
      salaryAmount: item.salary_min ?? null,
      salaryCurrency: item.salary_min != null ? "USD" : null,
      salaryFrequency: item.salary_min != null ? "yearly" : null,
      category: detectCategory(item.position, tags, description),
      duration: "permanent",
      employmentType: "FULL_TIME",
      accommodation: hasAccommodation(description),
      sourceUrl: item.url,
      postedDate: item.date ? item.date.split("T")[0] : null,
      tags: tags.map((t) => t.toLowerCase().replace(/\s+/g, "-")).slice(0, 10),
    });
  }

  console.log(
    `  📦 RemoteOK: ${jobs.length} relevant jobs fetched (of ${listings.length} total)`
  );
  return jobs;
}
