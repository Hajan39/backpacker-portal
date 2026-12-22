import { createLocalList } from "@/utils/local-list";

export const RECENT_JOBS_KEY = "bp.recentJobs.v1";
export const RECENT_JOBS_LIMIT = 8;

export type RecentJob = {
  id: string;
  title: string;
  company: string;
  location: string;
  country: string | null;
};

export const recentJobs = createLocalList(
  RECENT_JOBS_KEY,
  (value): value is RecentJob =>
    typeof value === "object" &&
    value !== null &&
    typeof (value as RecentJob).id === "string" &&
    typeof (value as RecentJob).title === "string"
);

export function rememberJob({
  id,
  title,
  company,
  location,
  country,
}: RecentJob): void {
  const rest = recentJobs.read().filter((job) => job.id !== id);
  recentJobs.write(
    [{ id, title, company, location, country }, ...rest].slice(
      0,
      RECENT_JOBS_LIMIT
    )
  );
}
