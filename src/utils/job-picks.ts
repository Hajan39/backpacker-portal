import type { Job } from "@/types/jobs";

/**
 * A varied selection from jobs sorted newest first: one advert per company and
 * per title, taking countries in turn so one busy importer run cannot fill the
 * whole home page with a single place.
 */
export function pickVaried(jobs: Job[], count: number): Job[] {
  const seen = new Set<string>();
  const byCountry = new Map<string, Job[]>();
  for (const job of jobs) {
    const title = `t:${job.title.trim().toLowerCase()}`;
    const company = job.company ? `c:${job.company.trim().toLowerCase()}` : "";
    if (seen.has(title) || (company && seen.has(company))) {
      continue;
    }
    seen.add(title);
    if (company) {
      seen.add(company);
    }
    const country = job.country ?? "";
    byCountry.set(country, [...(byCountry.get(country) ?? []), job]);
  }
  const picks: Job[] = [];
  const queues = [...byCountry.values()];
  for (let round = 0; picks.length < count; round += 1) {
    const next = queues.flatMap((queue) => queue.slice(round, round + 1));
    if (next.length === 0) {
      break;
    }
    picks.push(...next);
  }
  return picks.slice(0, count);
}
