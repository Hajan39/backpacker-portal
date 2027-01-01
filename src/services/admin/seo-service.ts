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
  /** The newest run, and the newest one that went well. */
  lastRun: SeoRun | null;
  lastGood: SeoRun | null;
};

const CHANGES = 20;

const newestRun = () =>
  supabase
    .from("seo_runs")
    .select("*")
    .eq("source", "pages")
    .order("started_at", { ascending: false })
    .limit(1);

export async function getSeoState(): Promise<SeoState> {
  const [findings, changes, runs, good] = await Promise.all([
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
    newestRun(),
    newestRun().is("problem", null),
  ]);
  const failed = [findings, changes, runs, good].find(({ error }) => error);
  if (failed?.error) {
    throw failed.error;
  }
  return {
    findings: findings.data ?? [],
    changes: changes.data ?? [],
    lastRun: runs.data?.[0] ?? null,
    lastGood: good.data?.[0] ?? null,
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
