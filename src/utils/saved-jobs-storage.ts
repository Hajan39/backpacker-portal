import { createLocalList } from "@/utils/local-list";

/** Jobs saved by visitors without an account. Newest first. */
export const SAVED_JOBS_KEY = "bp.savedJobs.v1";

export const savedJobs = createLocalList(
  SAVED_JOBS_KEY,
  (value): value is string => typeof value === "string"
);

export function toggleSavedJob(id: string): boolean {
  const ids = savedJobs.read();
  const saved = ids.includes(id);
  savedJobs.write(saved ? ids.filter((x) => x !== id) : [id, ...ids]);
  return !saved;
}

export function removeSavedJobs(remove: string[]): void {
  savedJobs.write(savedJobs.read().filter((id) => !remove.includes(id)));
}
