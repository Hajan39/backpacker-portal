/**
 * What a coding agent may not do, or only after a person agreed. It is a net for
 * mistakes, not a wall: the rights in the database, on GitHub and on the host are.
 */
import { programs } from "./shell.mjs";

/** The live project. The address is public, it is in routes.json. */
const PRODUCTION = /ywxpegrotohnswhlhjyg|SUPABASE_DB_URL/;
const LOCAL_ADDRESS = /(@|\/\/|^)(localhost|127\.0\.0\.1|\[::1\])([:/]|$)/;
const FORCE = /^(--force|-[a-zA-Z]*f[a-zA-Z]*)$/;
const MAIN = /(^|:)(refs\/heads\/)?(main|master)$/;
const OWN_BRANCH = /(^|:)(refs\/heads\/)?claude\//;
const ENV_FILE = /(^|\/)\.env(\.[\w.-]+)?$/;
const EXAMPLE = /\.(example|sample)$/;
const MIGRATION = /(^|\/)supabase\/migrations\/([^/]+\.sql)$/;
const CURL_WRITES =
  /^(-d|--data.*|--json|-F|--form.*|-T|--upload-file)$|^(-X|--request)=?(POST|PUT|PATCH|DELETE)$/i;
const METHOD = /^(POST|PUT|PATCH|DELETE)$/i;
const RECURSIVE = /^(--recursive|-[a-zA-Z]*[rR][a-zA-Z]*)$/;
const WHOLE = /^(\/|~|\$HOME|\$\{HOME\}|\.|\.\.|\*|\.\/\*|\/\*|~\/\*?)\/?$/;
const PRECIOUS = /(^|\/)(\.git|src|api|supabase|public|tests|docs|scripts)\/?$/;
const PLUS = /^\+/;
const HEAD = /^HEAD$/;
/** -nm skips the checks, -mn is the message "n". */
const SHORT_NO_VERIFY = /^-[^-mFCct]*n/;
const DRY_RUN = /^(--dry-run|-[a-zA-Z]*n[a-zA-Z]*)$/;
const IN_PLACE = /^(-[a-zA-Z]*i|--in-place)/;
const HOOKS_OFF = /^LEFTHOOK=(0|false)$/;
const SECRET =
  /\b(sk_live_|rk_live_|whsec_|sb_secret_|AGE-SECRET-KEY-1)[A-Za-z0-9]{16,}|\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const GENERATED = {
  "src/routeTree.gen.ts": "`npm run build` writes it from src/routes",
  "src/types/database.generated.ts":
    "`npm run db:types` writes it from the migrations",
  "api/_notification-texts.ts":
    "`npm run i18n:notifications` writes it from public/locales",
  "package-lock.json": "`npm install` writes it",
};

const deny = (reason) => ({ decision: "deny", reason });
const ask = (reason) => ({ decision: "ask", reason });

/**
 * @param path     a file about to change
 * @param isOnMain tells whether a migration is on main, so production has run it
 */
export function guardFile(path, isOnMain, content = "") {
  const file = path.replaceAll("\\", "/");
  if (SECRET.test(content)) {
    return deny(
      "This looks like a secret. Secrets belong into the settings of the host or GitHub, never into a file."
    );
  }
  if (ENV_FILE.test(file) && !EXAMPLE.test(file)) {
    return ask("Files with secrets are changed by a person.");
  }
  const migration = file.match(MIGRATION)?.[2];
  if (migration && isOnMain(migration)) {
    return deny(
      "Production has run this migration. Write a new one: npm run db:new -- name_of_the_change"
    );
  }
  const generated = Object.keys(GENERATED).find(
    (name) => file === name || file.endsWith(`/${name}`)
  );
  return generated
    ? deny(`${generated} is generated. ${GENERATED[generated]}.`)
    : null;
}

function guardPush(args, branch) {
  const targets = args.filter((arg) => !arg.startsWith("-")).slice(1);
  const names = targets.length > 0 ? targets : [branch];
  // `git push origin HEAD` pushes the present branch.
  const to = names.map((name) => name.replace(PLUS, "").replace(HEAD, branch));
  const onMain = to.some((name) => MAIN.test(name));
  const lease = args.some((arg) => arg.startsWith("--force-with-lease"));
  const force =
    args.some((arg) => FORCE.test(arg)) ||
    names.some((name) => name.startsWith("+"));
  const removes =
    args.includes("--delete") ||
    args.includes("-d") ||
    args.includes("--mirror") ||
    targets.some((name) => name.startsWith(":"));
  if (onMain && (force || lease || removes)) {
    return deny("The history of main is never rewritten.");
  }
  if (args.includes("--mirror") || args.includes("--all")) {
    return ask("This pushes every branch.");
  }
  if (onMain) {
    return ask(
      "Pushing to main deploys the site and changes the live database. The owner decides about it."
    );
  }
  if (force || (lease && !to.every((name) => OWN_BRANCH.test(name)))) {
    return ask(
      "This can overwrite the work of somebody else. Use --force-with-lease on your own claude/ branch."
    );
  }
  return null;
}

function guardGit(args, branch) {
  let at = 0;
  const settings = [];
  while (args[at]?.startsWith("-")) {
    const takesValue = ["-C", "-c", "--git-dir", "--work-tree"].includes(
      args[at]
    );
    if (args[at] === "-c") {
      settings.push(args[at + 1] ?? "");
    }
    at += takesValue ? 2 : 1;
  }
  const command = args[at];
  const rest = args.slice(at + 1);
  const options = rest.slice(
    0,
    rest.includes("--") ? rest.indexOf("--") : undefined
  );
  if (
    settings.some((setting) => setting.startsWith("core.hooksPath")) ||
    (["commit", "push", "merge", "rebase", "am"].includes(command) &&
      options.includes("--no-verify")) ||
    (command === "commit" && options.some((arg) => SHORT_NO_VERIFY.test(arg)))
  ) {
    return deny(
      "The checks before a commit and a push are not skipped. Fix what they report."
    );
  }
  if (command === "push") {
    return guardPush(rest, branch);
  }
  if (command === "reset" && options.includes("--hard")) {
    return ask("This throws away changes that are not committed.");
  }
  if (
    command === "clean" &&
    options.some((arg) => FORCE.test(arg)) &&
    !options.some((arg) => DRY_RUN.test(arg))
  ) {
    return ask("This deletes files git does not know.");
  }
  if (
    ["checkout", "restore"].includes(command) &&
    rest.some((arg) => arg === "." || arg === ":/") &&
    !rest.includes("--staged")
  ) {
    return ask("This throws away changes that are not committed.");
  }
  if (command === "stash" && options[0] === "clear") {
    return ask("The stash is shared by all worktrees.");
  }
  return null;
}

function guardSupabase(args, variables) {
  // Behind options such as --workdir folder.
  const at = args.findIndex((arg) => arg === "db" || arg === "migration");
  const group = args[at];
  const command = args.slice(at + 1).find((arg) => !arg.startsWith("-"));
  const address = args.find(
    (arg, place) =>
      arg.startsWith("--db-url=") || args[place - 1] === "--db-url"
  );
  const away =
    args.some(
      (arg) =>
        arg === "--linked" ||
        arg.startsWith("--remote") ||
        arg.startsWith("--project-ref") ||
        arg.startsWith("--project-id")
    ) ||
    (address !== undefined && !LOCAL_ADDRESS.test(address)) ||
    PRODUCTION.test([...args, ...variables].join(" "));
  if (group === "db" && command === "push" && !args.includes("--local")) {
    return deny(
      "Migrations reach production only through db-migrate.yml, after the owner merged them."
    );
  }
  if (
    away &&
    ((group === "db" && command === "reset") || group === "migration")
  ) {
    return deny(
      "Only the local database is reset or repaired: npm run db:reset"
    );
  }
  return away ? ask("This works with the live project.") : null;
}

function guardDatabase(name, args, variables) {
  const words = [...args, ...variables];
  if (!words.some((word) => PRODUCTION.test(word))) {
    return null;
  }
  if (["psql", "pg_restore", "pgcli"].includes(name)) {
    return deny("Agents do not connect to the live database.");
  }
  if (name === "pg_dump") {
    return ask("This reads the data of members.");
  }
  const writes = args.some(
    (arg, place) =>
      CURL_WRITES.test(arg) ||
      (["-X", "--request"].includes(args[place - 1]) && METHOD.test(arg))
  );
  return ["curl", "wget", "http", "https"].includes(name) && writes
    ? deny("This writes to the live project.")
    : null;
}

/** Files a program changes, as far as its arguments tell. */
function changedFiles({ name, args, writes }) {
  const files = args.filter((arg) => !arg.startsWith("-"));
  if (
    ["rm", "tee", "truncate", "unlink"].includes(name) ||
    (name === "sed" && args.some((arg) => IN_PLACE.test(arg)))
  ) {
    return [...writes, ...files];
  }
  if (name === "mv") {
    return [...writes, ...files];
  }
  return name === "cp" ? [...writes, ...files.slice(-1)] : writes;
}

function guardProgram(program, { branch, isOnMain }) {
  const { name, args, variables } = program;
  if (variables.some((variable) => HOOKS_OFF.test(variable))) {
    return deny(
      "The checks before a commit and a push are not skipped. Fix what they report."
    );
  }
  if (
    name === "rm" &&
    args.some((arg) => RECURSIVE.test(arg)) &&
    args.some((arg) => WHOLE.test(arg) || PRECIOUS.test(arg))
  ) {
    return ask("This deletes a whole part of the project.");
  }
  for (const file of changedFiles(program)) {
    const found = guardFile(file, isOnMain);
    // Tools may delete and write generated files, people and agents do not edit them.
    if (found && !(name === "rm" && found.reason.includes("generated"))) {
      return found;
    }
  }
  if (name === "git") {
    return guardGit(args, branch);
  }
  if (name === "supabase") {
    return guardSupabase(args, variables);
  }
  return guardDatabase(name, args, variables);
}

/** @returns {{ decision: "ask" | "deny", reason: string } | null} */
export function guardCommand(command, context) {
  const found = programs(command)
    .map((program) => guardProgram(program, context))
    .filter(Boolean);
  return found.find(({ decision }) => decision === "deny") ?? found[0] ?? null;
}
