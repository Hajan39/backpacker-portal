import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";

/** What the weekly check found (docs/seo.md). The database lets in administrators only. */
type Tables = Database["public"]["Tables"];
export type SeoFinding = Tables["seo_findings"]["Row"];
export type SeoPageText = Pick<
  Tables["seo_pages"]["Row"],
  "path" | "title" | "description"
>;
export type SeoSpeed = Tables["seo_speed"]["Row"];
export type SeoChange = Tables["seo_changes"]["Row"];
export type SeoRun = Tables["seo_runs"]["Row"];
type Functions = Database["public"]["Functions"];
export type SeoJobGroup = Functions["seo_job_groups"]["Returns"][number];
export type SeoChangeEffect =
  Functions["seo_change_effects"]["Returns"][number];
export type SeoState = {
  findings: SeoFinding[];
  changes: SeoChange[];
  /** By source: the newest run, and the newest one that went well. */
  runs: Record<SeoSource, { last?: SeoRun; good?: SeoRun }>;
};
export const SEO_SOURCES = [
  "pages",
  "search",
  "index",
  "analytics",
  "speed",
] as const;
export type SeoSource = (typeof SEO_SOURCES)[number];

/** Clicks in Google, how often we were shown, and how high. */
export type SeoNumbers = {
  clicks: number;
  impressions: number;
  position: number;
};
/** What a run of the source "search" keeps about the last four weeks. */
export type SeoTotals = {
  from: string;
  to: string;
  now: SeoNumbers;
  before: SeoNumbers;
};
/** What real visitors of the whole site see; nothing when Google has too few of them. */
export type SeoSpeedTotals = {
  site: Pick<SeoSpeed, "real_shown_ms" | "real_answer_ms" | "real_shift">;
};
/** Visits from search engines, and what came of them. */
export type SeoVisits = { visits: number; sign_ups: number; answers: number };
/** What a run of the source "analytics" keeps about the last four weeks. */
export type SeoVisitTotals = {
  from: string;
  to: string;
  now: SeoVisits;
  before: SeoVisits;
};
/** The answer of the function seo_search_summary. */
export type SeoSummary = {
  sections: {
    section: string;
    pages: number;
    checked: number;
    indexed: number;
    shown: number;
    clicked: number;
  }[];
  states: { section: string; state: string; pages: number }[];
  pages: (SeoNumbers & { path: string })[];
  /** With the clicks our other pages as high would have had. */
  passed: (SeoNumbers & { path: string; expected?: number })[];
  queries: (SeoNumbers & { query: string })[];
};

const CHANGES = 20;

/** Each source runs once a week. */
const RUNS = 100;
const LANDINGS = 20;

export async function getSeoState(): Promise<SeoState> {
  const [findings, changes, runs] = await Promise.all([
    supabase
      .from("seo_findings")
      .select("*")
      .is("resolved_at", null)
      .order("priority")
      .order("pages", { ascending: false }),
    supabase
      .from("seo_changes")
      .select("*")
      .order("seen_at", { ascending: false })
      .order("id")
      .limit(CHANGES),
    supabase
      .from("seo_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(RUNS),
  ]);
  const failed = [findings, changes, runs].find(({ error }) => error);
  if (failed?.error) {
    throw failed.error;
  }
  const of = (source: SeoSource) => {
    const own = (runs.data ?? []).filter((run) => run.source === source);
    return { last: own[0], good: own.find(({ problem }) => !problem) };
  };
  return {
    findings: findings.data ?? [],
    changes: changes.data ?? [],
    runs: {
      pages: of("pages"),
      search: of("search"),
      index: of("index"),
      analytics: of("analytics"),
      speed: of("speed"),
    },
  };
}

export async function ignoreSeoFinding(
  id: number,
  ignored: boolean
): Promise<void> {
  const { error } = await supabase.rpc("admin_ignore_seo_finding", {
    p_id: id,
    p_ignored: ignored,
  });
  if (error) {
    throw error;
  }
}

export async function getSeoSummary(): Promise<SeoSummary> {
  const { data, error } = await supabase.rpc("seo_search_summary");
  if (error) {
    throw error;
  }
  // The database says only that it is JSON; its shape is in the migration.
  return data as SeoSummary;
}

export async function getSeoJobGroups(): Promise<SeoJobGroup[]> {
  const { data, error } = await supabase.rpc("seo_job_groups");
  if (error) {
    throw error;
  }
  return data;
}

export async function getSeoChangeEffects(): Promise<SeoChangeEffect[]> {
  const { data, error } = await supabase.rpc("seo_change_effects");
  if (error) {
    throw error;
  }
  return data;
}

/** Pages where the most visits from search engines begin. */
export async function getSeoLandings() {
  const { data, error } = await supabase
    .rpc("seo_visit_numbers")
    .gt("visits", 0)
    .order("visits", { ascending: false })
    .order("path")
    .limit(LANDINGS);
  if (error) {
    throw error;
  }
  return data;
}

/** The pages measured in one run, the slowest first. */
export async function getSeoSpeed(measured: string): Promise<SeoSpeed[]> {
  const { data, error } = await supabase
    .from("seo_speed")
    .select("*")
    .eq("measured_at", measured)
    .order("test_shown_ms", { ascending: false });
  if (error) {
    throw error;
  }
  return data;
}

/** What the last check read on these pages. */
export async function getSeoPageTexts(paths: string[]): Promise<SeoPageText[]> {
  const { data, error } = await supabase
    .from("seo_pages")
    .select("path, title, description")
    .in("path", paths);
  if (error) {
    throw error;
  }
  return data;
}
