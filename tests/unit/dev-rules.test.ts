import { existsSync, globSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

/** Keeps the AGENTS.md files true, and the rules a machine can check. */
const read = (file: string) => readFileSync(file, "utf8");

const ROOT_LINES = 200;
const NESTED_LINES = 100;
const VERCEL_FUNCTIONS = 12;
/** Older migrations are applied and stay as they are. */
const MIGRATIONS_FROM = "20261227";
const UNDATED = ["contact_submissions.sql", "user_settings.sql"];

const SKIPPED = ["node_modules", ".claude", ".git", "dist"];
const agentFiles = globSync("**/AGENTS.md", {
  exclude: (path) => SKIPPED.includes(basename(String(path))),
}).map((file) => file.replaceAll("\\", "/"));
const nested = agentFiles.filter((file) => file !== "AGENTS.md");

/** Inline code and shell blocks. Examples in other languages are not commands. */
function codeIn(text: string): string[] {
  const shell = [...text.matchAll(/```bash\n([\s\S]*?)```/g)].map(([, code]) =>
    code.replace(/#.*$/gm, "")
  );
  const prose = text.replace(/```[\s\S]*?```/g, "");
  return [...shell, ...[...prose.matchAll(/`([^`]+)`/g)].map(([, code]) => code)];
}

const PATH = /^(?!\/)[\w.$*-]+(\/[\w.$*-]+)+\/?$|^[\w.*-]+\.(cjs|css|json|jsonc|md|mjs|sql|ts|tsx|yml)$/;

function missingIn(file: string, text: string): string[] {
  const { scripts } = JSON.parse(read("package.json"));
  const code = codeIn(text);
  const commands = code
    .flatMap((part) => [...part.matchAll(/\bnpm run ([\w:-]+)/g)])
    .map(([, name]) => name)
    .filter((name) => !scripts[name])
    .map((name) => `npm run ${name}`);
  const paths = code
    .flatMap((part) => part.split(/\s+/))
    .filter((word) => PATH.test(word) && !existsSync(word))
    // Vitest also takes the beginning of a name.
    .filter((word) => globSync(word.includes("*") ? word : `${word}.*`).length === 0);
  const links = [...text.matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)/g)]
    .map(([, target]) => target)
    .filter((target) => !existsSync(join(dirname(file), target)));
  return [...commands, ...paths, ...links];
}

describe("AGENTS.md", () => {
  it("is found, and the root file names every other one", () => {
    expect(nested.length).toBeGreaterThan(0);
    const root = read("AGENTS.md");
    expect(nested.filter((file) => !root.includes(`(${file})`))).toEqual([]);
  });

  it.each(agentFiles)("%s names only commands and files that exist", (file) => {
    expect(missingIn(file, read(file))).toEqual([]);
  });

  it.each(agentFiles)("%s stays short", (file) => {
    const most = file === "AGENTS.md" ? ROOT_LINES : NESTED_LINES;
    expect(read(file).trimEnd().split("\n").length).toBeLessThanOrEqual(most);
  });

  it("notices what is missing", () => {
    const text =
      "`npm run nothing`, `src/nothing.ts`, `gone.json`, [x](gone.md), `npm run dev`, `src/main.tsx`, `@/x/y`";
    expect(missingIn("AGENTS.md", text)).toEqual([
      "npm run nothing",
      "src/nothing.ts",
      "gone.json",
      "gone.md",
    ]);
  });
});

it("there are no more functions than the Vercel plan allows", () => {
  const functions = globSync("api/**/*.{js,mjs,ts}").filter(
    (file) => !/(^|[\\/])[_.]/.test(file)
  );
  expect(functions.length).toBeLessThanOrEqual(VERCEL_FUNCTIONS);
});

it("the nightly clean-up prints counts, not adverts: its log is public", () => {
  const workflow = read(".github/workflows/cleanup-jobs.yml");
  const printed = [...workflow.matchAll(/^\s*SELECT ([\s\S]*?)\bFROM /gm)].map(([, columns]) => columns);
  expect(printed.length).toBeGreaterThan(0);
  expect(printed.join()).not.toMatch(/\b(id|title|company|location|description|email)\b/);
});

const NAME = /^\d{4}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])([01]\d|2[0-3])[0-5]\d[0-5]\d_[a-z0-9_]+\.sql$/;
const KEYWORD = /^(ALTER|COMMENT|CREATE|DELETE|DO|DROP|GRANT|INSERT|REVOKE|SELECT|UPDATE)\b/;

/** What a migration does against supabase/AGENTS.md. */
function brokenIn(name: string, sql: string, reviewed: string): string[] {
  const statements = sql
    .replace(/\$(\w*)\$[\s\S]*?\$\1\$/g, "''")
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(";")
    .map((statement) => statement.trim().replace(/\s+/g, " "));
  const all = statements.join(";\n").toLowerCase().replaceAll('"', "");
  const broken = NAME.test(name) ? [] : ["name"];
  for (const original of statements) {
    if (KEYWORD.test(original)) {
      broken.push(`uppercase: ${original.slice(0, 40)}`);
    }
    const statement = original.toLowerCase();
    const table = statement
      .match(/^create (?:unlogged )?table (?:if not exists )?([\w."]+)/)?.[1]
      .replaceAll('"', "");
    if (table && !all.includes(`alter table ${table} enable row level security`)) {
      broken.push(`no row level security: ${table}`);
    }
    if (statement.startsWith("create policy")) {
      const [head] = statement
        .replace(/^create policy ("[^"]*"|\w+)/, "")
        .split(/ (?:using|with check) ?\(/);
      if (!/ for (select|insert|update|delete)\b/.test(head)) {
        broken.push(`policy for more than one action: ${original.slice(0, 60)}`);
      }
      if (!/ to \w+$/.test(head)) {
        broken.push(`policy not for one role: ${original.slice(0, 60)}`);
      }
      if (/(?<!select )auth\.(uid|jwt)\(\)/.test(statement)) {
        broken.push(`bare auth.uid(): ${original.slice(0, 60)}`);
      }
    }
    const fn = statement.match(
      /^create (?:or replace )?function ([\w."]+)/
    )?.[1].replaceAll('"', "");
    if (fn && !/set search_path (=|to) ''/.test(statement)) {
      broken.push(`search_path: ${fn}`);
    }
    if (
      fn &&
      statement.includes("security definer") &&
      !reviewed.includes(`\`${fn.replace("public.", "")}\``)
    ) {
      broken.push(`not in docs/security-definer-functions.md: ${fn}`);
    }
  }
  return broken;
}

describe("new migrations", () => {
  it("follow supabase/AGENTS.md", () => {
    const reviewed = read("docs/security-definer-functions.md");
    const broken = globSync("supabase/migrations/*.sql")
      .map((file) => basename(file))
      .filter((name) => name >= MIGRATIONS_FROM && !UNDATED.includes(name))
      .flatMap((name) =>
        brokenIn(name, read(`supabase/migrations/${name}`), reviewed).map(
          (problem) => `${name}: ${problem}`
        )
      );
    expect(broken, "See supabase/AGENTS.md").toEqual([]);
  });

  it("are checked for each rule", () => {
    const bad = `
      CREATE TABLE public.a (id uuid);
      create policy "for all of them" on public.a using (auth.uid() = id);
      create policy b on public.a for select to anon, authenticated using (true);
      create function public.c() returns int language sql security definer
        set search_path = public as $$ select 1; $$;`;
    expect(brokenIn("20261227250000_a.sql", bad, "")).toEqual([
      "name",
      "uppercase: CREATE TABLE public.a (id uuid)",
      "no row level security: public.a",
      expect.stringContaining("more than one action"),
      expect.stringContaining("one role"),
      expect.stringContaining("bare auth.uid()"),
      expect.stringContaining("one role"),
      "search_path: public.c",
      "not in docs/security-definer-functions.md: public.c",
    ]);
    // The examples in the document follow their own rules.
    const examples = [
      ...read("docs/database-rules.md").matchAll(/```sql\n([\s\S]*?)```/g),
    ].map(([, sql]) => sql);
    expect(examples.length).toBeGreaterThan(0);
    expect(brokenIn("20261227120000_a.sql", examples.join("\n"), "")).toEqual([]);
  });
});

describe("workflows", () => {
  it("give a secret to a step, never to all of them", () => {
    const shared = globSync(".github/workflows/*.yml").filter((file) =>
      /^env:\n(?:(?: .*)?\n)*? .*secrets\./m.test(read(file))
    );
    expect(shared).toEqual([]);
  });

  it("migrate the database only from main", () => {
    const jobs = read(".github/workflows/db-migrate.yml").split("\njobs:\n")[1];
    const names = jobs.match(/^ {2}[\w-]+:$/gm) ?? [];
    const guards = jobs.match(/^ {4}if: github\.ref == 'refs\/heads\/main'$/gm) ?? [];
    expect(names.length).toBeGreaterThan(0);
    expect(guards).toHaveLength(names.length);
  });
});
