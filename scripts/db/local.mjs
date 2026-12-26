/**
 * The database for development: Postgres of Supabase in Docker, with our schema
 * and no data. It has no way to reach another database: there is no address to
 * give it, and it refuses a Docker that is not on this machine.
 *
 *   node scripts/db/local.mjs start | reset | stop | lint | test | types [--check]
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { pathToFileURL } from "node:url";

const MIGRATIONS = "supabase/migrations";
export const TYPES = "src/types/database.generated.ts";
/** Not the folder supabase/: the CLI would run migrations older than the schema. */
const STACK = "node_modules/.cache/supabase-local";

const DATED = /^\d{14}_/;
const FIRST_NAME = /\d{14}_\w+\.sql/;
const PROJECT = /^project_id = "([\w-]+)"/m;
const LOCAL_DOCKER =
  /^(unix:\/\/|npipe:\/\/|tcp:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$))/;
export const isLocalDocker = (host) => !host || LOCAL_DOCKER.test(host);

/** The dated migrations that schema.sql does not contain yet, in order. */
export function newerMigrations(schema, files) {
  const last = schema.match(FIRST_NAME)?.[0];
  if (!last) {
    throw new Error("supabase/schema.sql does not name its last migration");
  }
  return files.filter((file) => DATED.test(file) && file > last).sort();
}

/** What the fresh database has already, or the migrations set. */
export const loadable = (schema) =>
  schema.replace(
    /^(CREATE SCHEMA public|COMMENT ON SCHEMA public|ALTER DEFAULT PRIVILEGES).*$/gm,
    ""
  );

// The live database grants nothing by itself; a new Supabase does.
const PREPARE = `
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists btree_gist with schema extensions;
insert into storage.buckets (id, name, public)
  values ('listings', 'listings', true), ('profiles', 'profiles', true)
  on conflict (id) do nothing;
`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function run(command, args, { input, capture = false } = {}) {
  const { status, stdout, error } = spawnSync(command, args, {
    input,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: [
      input === undefined ? "inherit" : "pipe",
      capture ? "pipe" : "inherit",
      "inherit",
    ],
  });
  if (error || status !== 0) {
    fail(
      `Failed: ${command} ${args.slice(0, 4).join(" ")} (${error?.message ?? status})`
    );
  }
  return stdout;
}
const supabase = (args, options) =>
  run(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", ...args, "--workdir", STACK],
    options
  );

function container() {
  const id = readFileSync(`${STACK}/supabase/config.toml`, "utf8").match(
    PROJECT
  )?.[1];
  return `supabase_db_${id}`;
}
const isRunning = () => {
  try {
    return (
      spawnSync("docker", ["exec", container(), "true"], { stdio: "ignore" })
        .status === 0
    );
  } catch {
    return false; // No stack was made yet.
  }
};
const psql = (input, args = []) =>
  run(
    "docker",
    [
      "exec",
      "-i",
      container(),
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-X",
      "-q",
      "-v",
      "ON_ERROR_STOP=1",
      ...args,
    ],
    { input, capture: true }
  );

function needDocker() {
  if (!isLocalDocker(process.env.DOCKER_HOST)) {
    fail(
      "DOCKER_HOST is another machine. These commands work only on this one."
    );
  }
  if (spawnSync("docker", ["info"], { stdio: "ignore" }).status !== 0) {
    fail(
      "Docker is not running. Start it (https://docs.docker.com/get-docker/) and try again."
    );
  }
}
function needDatabase() {
  needDocker();
  if (!isRunning()) {
    fail("The local database is not running. Run `npm run db:start` first.");
  }
}

function start() {
  needDocker();
  mkdirSync(`${STACK}/supabase`, { recursive: true });
  cpSync("supabase/config.toml", `${STACK}/supabase/config.toml`);
  if (!isRunning()) {
    supabase(["db", "start"]);
  }
  const loaded = psql("select to_regclass('public.jobs') is not null", ["-At"]);
  if (loaded.trim() === "t") {
    console.log("Already running. `npm run db:reset` builds it again.");
    return;
  }
  psql(PREPARE);
  const schema = readFileSync("supabase/schema.sql", "utf8");
  psql(loadable(schema), ["--single-transaction"]);
  const files = readdirSync(MIGRATIONS);
  // What is published for live updates is not part of a dump of the schema.
  const live = files.filter((file) => file.includes("_realtime_")).sort();
  for (const file of [...newerMigrations(schema, files), ...live]) {
    console.log(`Applying ${file}`);
    psql(readFileSync(`${MIGRATIONS}/${file}`, "utf8"), [
      "--single-transaction",
    ]);
  }
  console.log("Ready on 127.0.0.1:54322, without data.");
}

function stop() {
  needDocker();
  mkdirSync(`${STACK}/supabase`, { recursive: true });
  cpSync("supabase/config.toml", `${STACK}/supabase/config.toml`);
  supabase(["stop", "--no-backup"]);
}

function types(check) {
  needDatabase();
  const raw = supabase(["gen", "types", "typescript", "--schema", "public"], {
    capture: true,
  });
  const text = run(
    process.execPath,
    [
      "node_modules/@biomejs/biome/bin/biome",
      "format",
      `--stdin-file-path=${TYPES}`,
    ],
    {
      input: `// Generated by \`npm run db:types\`. Do not edit.\n${raw}`,
      capture: true,
    }
  );
  if (!check) {
    writeFileSync(TYPES, text);
    console.log(`Wrote ${TYPES}`);
  } else if (readFileSync(TYPES, "utf8") !== text) {
    fail(`${TYPES} does not match the migrations. Run \`npm run db:types\`.`);
  }
}

const COMMANDS = {
  start,
  stop,
  reset() {
    stop();
    start();
  },
  lint() {
    needDatabase();
    supabase([
      "db",
      "lint",
      "--schema",
      "public,private",
      "--level",
      "error",
      "--fail-on",
      "error",
    ]);
    supabase([
      "db",
      "advisors",
      "--type",
      "security",
      "--level",
      "warn",
      "--fail-on",
      "error",
    ]);
  },
  test() {
    needDatabase();
    supabase(["test", "db", `${process.cwd()}/supabase/tests`]);
  },
  types: () => types(false),
  "types --check": () => types(true),
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const command = COMMANDS[process.argv.slice(2).join(" ")];
  if (!command) {
    fail(
      `Use one of: ${Object.keys(COMMANDS).join(", ")}. An address cannot be given.`
    );
  }
  command();
}
