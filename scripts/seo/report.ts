/**
 * Tells administrators once a week what search engines need (docs/seo.md). It only asks
 * the database, which knows who they are; /api/notify sends the e-mail.
 */
import { pathToFileURL } from "node:url";
import type { FetchDeps } from "../shared/http.ts";
import { callDatabase, codeOf, databaseFrom, SeoProblem } from "./store.ts";

export async function report(
  env: NodeJS.ProcessEnv,
  deps: FetchDeps = {}
): Promise<void> {
  const answer = await callDatabase(
    databaseFrom(env),
    "rpc/tell_admins_about_seo",
    {},
    deps
  );
  if (!(await answer.json())) {
    throw new SeoProblem("report_nobody");
  }
}

async function main(): Promise<void> {
  await report(process.env);
  console.log("The summary is waiting.");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error: unknown) => {
    console.error(codeOf(error));
    process.exitCode = 1;
  });
}
