/**
 * Keeps the public job list useful: hides imported jobs that are not work for
 * travellers, work whose season is over and repeated copies of the same advert,
 * and corrects categories, durations and texts stored as HTML with the current
 * rules. Nothing is deleted; a hidden job keeps its page. Jobs posted by members
 * are never touched.
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx curate-jobs.ts [--dry-run]
 */
import { fileURLToPath } from "node:url";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseClient } from "../shared/job-importer.ts";
import { detectDuration } from "../shared/parsing-utils.ts";
import { readableDescription } from "../shared/readable-text.ts";
import {
  detectCategory,
  isOutOfSeason,
  isTravelJob,
} from "../shared/relevance.ts";

const PAGE_SIZE = 1000;
const UPDATE_CHUNK = 100;
// The same advert posted for many towns: enough to show it, not to flood.
const MAX_COPIES_PER_COUNTRY = 3;
const NON_WORD = /[^\p{L}\p{N}]+/gu;

export type CuratedJob = {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  category: string;
  duration: string;
  country: string | null;
  source: string;
  salary_frequency: string | null;
  listed: boolean;
};

export type Change = {
  id: string;
  patch: Partial<
    Pick<CuratedJob, "listed" | "category" | "duration" | "description">
  >;
};

const key = (value: string): string =>
  value.toLowerCase().replace(NON_WORD, " ").trim();

function isRelevant(job: CuratedJob, today: Date): boolean {
  if (isOutOfSeason(job.title, today)) {
    return false;
  }
  // RemoteOK has its own tag filter and no travel vocabulary.
  if (job.source === "remoteok") {
    return true;
  }
  return isTravelJob({
    title: job.title,
    company: job.company,
    description: job.description,
    salaryFrequency: job.salary_frequency,
  });
}

function categoryOf(job: CuratedJob): string {
  if (job.source === "remoteok") {
    return "remote";
  }
  const detected = detectCategory(job.title, job.description);
  return detected === "other" && job.category !== "remote"
    ? job.category
    : detected;
}

/** What should change. `jobs` must be ordered newest first. */
export function curate(jobs: CuratedJob[], today = new Date()): Change[] {
  const copies = new Map<string, number>();
  const places = new Set<string>();
  const changes: Change[] = [];

  for (const job of jobs) {
    let listed = isRelevant(job, today);
    if (listed) {
      const advert = `${key(job.company)}|${key(job.title)}|${job.country ?? ""}`;
      const place = `${advert}|${key(job.location)}`;
      const count = copies.get(advert) ?? 0;
      listed = count < MAX_COPIES_PER_COUNTRY && !places.has(place);
      if (listed) {
        copies.set(advert, count + 1);
        places.add(place);
      }
    }

    const patch: Change["patch"] = {};
    const description =
      job.source === "remoteok"
        ? readableDescription(job.description, true)
        : job.description;
    if (description !== job.description) {
      patch.description = description;
    }
    if (listed !== job.listed) {
      patch.listed = listed;
    }
    if (listed) {
      const category = categoryOf(job);
      if (category !== job.category) {
        patch.category = category;
      }
      // Jobs without a stated length were stored as "permanent", and Adzuna's
      // "seasonal" ones as "1-3 months"; neither was in the advert.
      const duration = detectDuration(`${job.title}. ${description}`);
      const guessed = job.duration === "permanent" || job.source === "adzuna";
      if (guessed && duration !== job.duration) {
        patch.duration = duration;
      }
    }
    if (Object.keys(patch).length > 0) {
      changes.push({ id: job.id, patch });
    }
  }
  return changes;
}

async function fetchImportedJobs(
  supabase: SupabaseClient
): Promise<CuratedJob[]> {
  const rows: CuratedJob[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("jobs")
      .select(
        "id,title,company,location,description,category,duration,country,source,salary_frequency,listed"
      )
      .not("source", "is", null)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      throw new Error(`Failed to read jobs: ${error.message}`);
    }
    rows.push(...(data as CuratedJob[]));
    if (data.length < PAGE_SIZE) {
      return rows;
    }
  }
}

/** Rows that get the same patch are updated together. */
async function applyChanges(
  supabase: SupabaseClient,
  changes: Change[]
): Promise<void> {
  const groups = new Map<string, string[]>();
  for (const { id, patch } of changes) {
    const k = JSON.stringify(patch);
    groups.set(k, [...(groups.get(k) ?? []), id]);
  }
  for (const [patch, ids] of groups) {
    for (let i = 0; i < ids.length; i += UPDATE_CHUNK) {
      const { error } = await supabase
        .from("jobs")
        .update(JSON.parse(patch))
        .in("id", ids.slice(i, i + UPDATE_CHUNK));
      if (error) {
        throw new Error(`Failed to update jobs: ${error.message}`);
      }
    }
  }
}

async function main() {
  const supabase = createSupabaseClient();
  const jobs = await fetchImportedJobs(supabase);
  const changes = curate(jobs);
  const count = (listed: boolean) =>
    changes.filter((c) => c.patch.listed === listed).length;
  console.log(
    `Imported jobs: ${jobs.length}; to hide: ${count(false)}; to show again: ${count(true)}; rows to change: ${changes.length}`
  );
  if (process.argv.includes("--dry-run")) {
    return;
  }
  await applyChanges(supabase, changes);
}

// Only run when invoked directly (not when imported by a test).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error("Curating jobs failed:", error);
    process.exit(1);
  });
}
