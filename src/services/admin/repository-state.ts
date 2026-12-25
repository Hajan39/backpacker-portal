import type { RepositoryState } from "./setup-state";

const REPO = "https://api.github.com/repos/Hajan39/backpacker-portal";
const TIMEOUT_MS = 8000;

/** The repository is public, so this needs no key. */
async function github<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${REPO}/${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

async function openIssues(): Promise<number[] | null> {
  const issues = await github<{ number: number }[]>(
    "issues?state=open&per_page=100"
  );
  return issues?.map(({ number }) => number) ?? null;
}

async function ruleTypes(): Promise<string[] | null> {
  const rules = await github<{ type: string }[]>("rules/branches/main");
  return rules?.map(({ type }) => type) ?? null;
}

/** The run ends well even when nothing is set up, so its steps are read. */
async function lastBackup(): Promise<RepositoryState["backup"]> {
  const runs = await github<{
    workflow_runs: { id: number; status: string; created_at: string }[];
  }>("actions/workflows/data-backup.yml/runs?status=completed&per_page=1");
  if (!runs) {
    return null;
  }
  const [run] = runs.workflow_runs;
  if (!run) {
    return { state: "off", at: null };
  }
  const jobs = await github<{
    jobs: {
      conclusion: string;
      steps: { name: string; conclusion: string }[];
    }[];
  }>(`actions/runs/${run.id}/jobs`);
  const [job] = jobs?.jobs ?? [];
  if (!job) {
    return null;
  }
  const saved = job.steps.find(({ name }) => name === "Back up")?.conclusion;
  if (job.conclusion !== "success") {
    return { state: "failed", at: run.created_at };
  }
  return { state: saved === "success" ? "done" : "off", at: run.created_at };
}

/** Asked from the browser: GitHub limits questions by address. */
export async function getRepositoryState(): Promise<RepositoryState> {
  const [issues, rules, backup] = await Promise.all([
    openIssues(),
    ruleTypes(),
    lastBackup(),
  ]);
  return { issues, rules, backup };
}
