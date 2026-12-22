/**
 * Per-source outcome of an import run, and the rules for failing the run.
 */
import type { SourceBatch, SourceResult } from "./types.ts";

export function emptyResult(batch: SourceBatch): SourceResult {
  return {
    source: batch.source,
    fetched: batch.fetched,
    imported: 0,
    refreshed: 0,
    skipped: batch.skipped,
    failed: 0,
    errors: [...batch.errors],
  };
}

/** Zero items is abnormal for every feed we read, so it fails the run too. */
export function isSourceFailure(result: SourceResult): boolean {
  return result.errors.length > 0 || result.failed > 0 || result.fetched === 0;
}

const MAX_PRINTED_ERRORS = 10;
const COLUMNS = [
  "fetched",
  "imported",
  "refreshed",
  "skipped",
  "failed",
] as const;

export function formatSummary(results: SourceResult[]): string {
  const header = `${"source".padEnd(18)}${COLUMNS.map((c) => c.padStart(10)).join("")}  status`;
  const rows = results.map((r) => {
    const counts = COLUMNS.map((c) => String(r[c]).padStart(10)).join("");
    const status = isSourceFailure(r) ? "FAILED" : "ok";
    return `${r.source.padEnd(18)}${counts}  ${status}`;
  });
  const errors = results.flatMap((r) => {
    const messages = [...r.errors];
    if (r.fetched === 0) {
      messages.unshift("fetched zero items");
    }
    const shown = messages
      .slice(0, MAX_PRINTED_ERRORS)
      .map((m) => `  [${r.source}] ${m}`);
    const hidden = messages.length - shown.length;
    return hidden > 0 ? [...shown, `  [${r.source}] +${hidden} more`] : shown;
  });
  return [header, ...rows, ...errors].join("\n");
}

/** Print the summary table and return the process exit code. */
export function reportResults(results: SourceResult[]): number {
  console.log(`\n${formatSummary(results)}\n`);
  return results.some(isSourceFailure) ? 1 : 0;
}
