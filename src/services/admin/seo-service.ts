import { supabase } from "@/settings/supabase";
import type { Database } from "@/types/database.types";

/** What the weekly check found (docs/seo.md). The database lets in administrators only. */
type Tables = Database["public"]["Tables"];
export type SeoFinding = Tables["seo_findings"]["Row"];
export type SeoChange = Tables["seo_changes"]["Row"];
export type SeoRun = Tables["seo_runs"]["Row"];
export type SeoState = {
  findings: SeoFinding[];
  changes: SeoChange[];
  /** By source: the newest run, and the newest one that went well. */
  runs: Record<SeoSource, { last?: SeoRun; good?: SeoRun }>;
};
export const SEO_SOURCES = ["pages", "search", "index"] as const;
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
  passed: (SeoNumbers & { path: string })[];
  queries: (SeoNumbers & { query: string })[];
};

const CHANGES = 20;

/** Each source runs once a week. */
const RUNS = 60;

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
    runs: { pages: of("pages"), search: of("search"), index: of("index") },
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
