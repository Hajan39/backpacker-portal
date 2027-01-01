import { expect, it } from "vitest";
import { report } from "./report.ts";

const ENV = { SUPABASE_URL: "https://db.test", SUPABASE_SERVICE_ROLE_KEY: "k" };
const run = (response: Response, env: object = ENV) =>
  report(env as NodeJS.ProcessEnv, {
    fetchImpl: () => Promise.resolve(response.clone()),
    sleep: () => Promise.resolve(),
  }).then(
    () => null,
    (error: Error) => error.message
  );

it("fails when nobody would read it, or nothing was sent", async () => {
  expect(await run(Response.json(1))).toBeNull();
  expect(await run(Response.json(0))).toBe("report_nobody");
  expect(await run(new Response(null, { status: 500 }))).toBe("database_500");
  expect(await run(Response.json(1), {})).toBe("settings_missing");
});
