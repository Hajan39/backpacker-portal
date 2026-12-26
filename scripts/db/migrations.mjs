/**
 * Files of migrations, without a database.
 *
 *   node scripts/db/migrations.mjs new add_trip_notes
 *   node scripts/db/migrations.mjs check
 *
 * `check` compares with main, or with the commit in MIGRATIONS_BASE: production
 * has run what is there, so it may not be edited, renamed or deleted, and what is
 * new has to come after it.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const DIR = "supabase/migrations";
const DATED = /^\d{14}_/;
const NOT_DIGITS = /\D/g;
const NAME = /^[a-z0-9]+(_[a-z0-9]+)*$/;
const DAY = 86_400_000;

const stamp = (date) => date.toISOString().replace(NOT_DIGITS, "").slice(0, 14);

/** Now in UTC, or the next midnight that is later than the newest file. */
export function nextStamp(files, now = new Date()) {
  const newest =
    files
      .filter((file) => DATED.test(file))
      .sort()
      .at(-1) ?? "";
  let time = now;
  while (stamp(time) <= newest.slice(0, 14)) {
    time = new Date((Math.floor(time.getTime() / DAY) + 1) * DAY);
  }
  return stamp(time);
}

/**
 * @param changes  [status, file] since the branch left main, as git names them
 * @param onMain   names of the files on main now
 */
export function problems(changes, onMain) {
  const newest =
    onMain
      .filter((file) => DATED.test(file))
      .sort()
      .at(-1) ?? "";
  return changes.flatMap(([status, file]) => {
    if (status !== "A") {
      return [`${file} is on main already: write a new migration instead`];
    }
    // The same file is on main when the branch was merged meanwhile.
    return file > newest || onMain.includes(file)
      ? []
      : [`${file} has to sort after ${newest}: rename it, see npm run db:new`];
  });
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const names = (text) =>
  text
    .split("\n")
    .filter((line) => line.endsWith(".sql"))
    .map((line) => line.replace(`${DIR}/`, ""));

function check() {
  const main = process.env.MIGRATIONS_BASE || "origin/main";
  let base;
  try {
    base = git("merge-base", main, "HEAD").trim();
  } catch {
    console.error(
      `Cannot compare with ${main}. Run \`git fetch origin main\` (in CI: fetch-depth: 0).`
    );
    process.exit(1);
  }
  const changed = names(
    git("diff", "--name-status", "--no-renames", base, "--", DIR)
  ).map((line) => line.split("\t"));
  const untracked = names(
    git("ls-files", "--others", "--exclude-standard", "--", DIR)
  ).map((file) => ["A", file]);
  const found = problems(
    [...changed, ...untracked],
    names(git("ls-tree", "--name-only", main, `${DIR}/`))
  );
  if (found.length > 0) {
    console.error(found.join("\n"));
    process.exit(1);
  }
  console.log(`Migrations fit ${main}.`);
}

function create(name) {
  if (!NAME.test(name ?? "")) {
    console.error("Usage: npm run db:new -- add_trip_notes");
    process.exit(1);
  }
  const file = `${DIR}/${nextStamp(readdirSync(DIR))}_${name}.sql`;
  if (!existsSync(file)) {
    writeFileSync(file, "-- What this is for.\n");
  }
  console.log(file);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [command, name] = process.argv.slice(2);
  if (command === "new") {
    create(name);
  } else if (command === "check") {
    check();
  } else {
    console.error("Use: new <name> or check");
    process.exit(1);
  }
}
