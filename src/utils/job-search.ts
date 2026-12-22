import { JOB_PERKS, type JobFilters, type JobPerk } from "@/types/jobs";

export const JOBS_PATH = "/marketplace/jobs";

/** The jobs search as it appears in the URL. */
export type JobSearch = {
  q?: string;
  category?: string;
  location?: string;
  country?: string;
  perks?: JobPerk[];
  duration?: string;
};

const COUNTRY_CODE = /^[A-Z]{2}$/;
const ENCODED_COMMA = /%2C/g;

export const isJobPerk = (value: string): value is JobPerk =>
  (JOB_PERKS as readonly string[]).includes(value);

export function parseJobSearch(query: string): JobSearch {
  const params = new URLSearchParams(query);
  const text = (key: string) => params.get(key)?.trim() || undefined;
  const country = text("country")?.toUpperCase();
  const wanted = new Set(params.get("perks")?.split(",") ?? []);
  const perks = JOB_PERKS.filter((perk) => wanted.has(perk));

  const search: JobSearch = {
    q: text("q"),
    category: text("category"),
    location: text("location"),
    country: country && COUNTRY_CODE.test(country) ? country : undefined,
    perks: perks.length > 0 ? perks : undefined,
    duration: text("duration"),
  };
  return Object.fromEntries(
    Object.entries(search).filter(([, value]) => value !== undefined)
  );
}

/** Link to the jobs list with these filters, e.g. for sharing. */
export function jobSearchHref(search: JobSearch): string {
  const params = new URLSearchParams();
  for (const key of [
    "q",
    "category",
    "location",
    "country",
    "duration",
  ] as const) {
    const value = search[key]?.trim();
    if (value) {
      params.set(key, value);
    }
  }
  if (search.perks?.length) {
    params.set("perks", search.perks.join(","));
  }
  const query = params.toString().replace(ENCODED_COMMA, ",");
  return query ? `${JOBS_PATH}?${query}` : JOBS_PATH;
}

export function toJobFilters({ q, ...rest }: JobSearch): JobFilters {
  return q ? { ...rest, title: q } : rest;
}
