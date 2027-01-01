import { type FetchDeps, fetchWithRetry } from "../shared/http.ts";

/** A problem with a short name, the only part of it that is stored or printed. */
export class SeoProblem extends Error {}

export const codeOf = (error: unknown): string =>
  error instanceof SeoProblem ? error.message : "unexpected";

export type Database = { url: string; key: string };

export function databaseFrom(env: NodeJS.ProcessEnv): Database {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = env;
  if (!(url && key)) {
    throw new SeoProblem("settings_missing");
  }
  return { url, key };
}

/** Calls a function of the database or adds a row, by the path. */
export async function callDatabase(
  { url, key }: Database,
  path: string,
  body: unknown,
  deps: FetchDeps
): Promise<Response> {
  const response = await fetchWithRetry(
    `${url}/rest/v1/${path}`,
    {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    deps
  );
  if (!response.ok) {
    throw new SeoProblem(`database_${response.status}`);
  }
  return response;
}

/** For /admin/seo. The reason matters more than a second failure of the database. */
export async function noteProblem(
  database: Database,
  source: string,
  started: Date,
  problem: string,
  deps: FetchDeps
): Promise<void> {
  await callDatabase(
    database,
    "seo_runs",
    { source, started_at: started.toISOString(), problem },
    deps
  ).catch(() => undefined);
}
