// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { guardCommand, guardFile } from "../../scripts/agents/guard.mjs";
import { remindersFor } from "../../scripts/agents/reminders.mjs";
import { isLocalDocker, loadable, newerMigrations } from "../../scripts/db/local.mjs";
import { nextStamp, problems } from "../../scripts/db/migrations.mjs";
import { codeState, hasPassed, remember } from "../../scripts/dev/code-state.mjs";
import { problem } from "../../scripts/dev/commit-msg.mjs";

const PROJECT = "ywxpegrotohnswhlhjyg";
const context = {
  branch: "claude/x",
  isOnMain: (name: string) => name === "20260101000000_old.sql",
};
const decide = (command: string, branch = context.branch) =>
  guardCommand(command, { ...context, branch })?.decision ?? "allow";

describe("the guard for commands", () => {
  it.each([
    "git push --force origin main",
    "git push -f origin HEAD:main",
    "git push origin +main",
    "git push --force-with-lease origin main",
    "git push origin :main",
    "cd x && git commit --no-verify -m 'fix: x'",
    "git commit -nm 'fix: x'",
    "git push --no-verify",
    "git -c core.hooksPath=/dev/null commit -m x",
    "LEFTHOOK=0 git commit -m x",
    "npx supabase db push",
    "npx --yes supabase@3.8.0 --workdir x db push",
    "supabase db reset --linked",
    "supabase db reset --db-url postgres://u@db.example.com/x",
    "supabase migration repair --linked",
    'psql "$SUPABASE_DB_URL" -c "select 1"',
    `curl -X POST https://${PROJECT}.supabase.co/rest/v1/jobs -d '{}'`,
    `bash -c "curl -d x https://${PROJECT}.supabase.co"`,
    "rm supabase/migrations/20260101000000_old.sql",
    "echo x > supabase/migrations/20260101000000_old.sql",
    "sed -i s/a/b/ src/routeTree.gen.ts",
  ])("denies %s", (command) => {
    expect(decide(command)).toBe("deny");
  });

  it.each([
    "git reset --hard HEAD~1",
    "git clean -fd",
    "git push --force origin claude/x",
    "git push origin main",
    "git push --force-with-lease origin somebody/else",
    "git checkout -- .",
    "timeout 60 git reset --hard",
    "echo $(git reset --hard)",
    "rm -rf src",
    "echo A=1 >> .env.local",
    "npx supabase gen types typescript --project-id x",
  ])("asks before %s", (command) => {
    expect(decide(command)).toBe("ask");
  });

  it.each([
    "git push -u origin claude/x",
    "git push --force-with-lease origin claude/x",
    "git push --force-with-lease",
    "git reset HEAD~1",
    "git clean -nd",
    "git commit -m 'docs: why git push --force origin main is refused'",
    "git commit -mn",
    "git commit -am 'fix: a'",
    "git commit -F - <<'EOF'\nfix: x\n\nnot git reset --hard\nEOF",
    "grep -rn 'supabase db push' docs",
    "npx supabase db reset --local",
    "supabase db reset --db-url postgres://postgres@127.0.0.1:54322/postgres",
    "npm run db:reset",
    `curl https://${PROJECT}.supabase.co/rest/v1/jobs`,
    "cat .env.local",
    "cat supabase/migrations/20260101000000_old.sql",
    "echo x > supabase/migrations/20270101000000_new.sql",
    "rm -rf node_modules dist",
    "npm test 2>&1 | tail -5",
    "npx biome check --write .",
  ])("lets through %s", (command) => {
    expect(decide(command)).toBe("allow");
  });

  it("knows that a push without a name goes to the present branch", () => {
    expect(decide("git push --force", "main")).toBe("deny");
    expect(decide("git push", "main")).toBe("ask");
    expect(decide("git push", "claude/x")).toBe("allow");
  });
});

it("the guard for files knows secrets, applied migrations and generated files", () => {
  const file = (path: string, content = "") =>
    guardFile(path, context.isOnMain, content)?.decision ?? "allow";
  expect(file("/a/.env")).toBe("ask");
  expect(file("/a/.env.example")).toBe("allow");
  expect(file("C:\\a\\supabase\\migrations\\20260101000000_old.sql")).toBe("deny");
  expect(file("/a/supabase/migrations/20270101000000_new.sql")).toBe("allow");
  expect(file("/a/src/types/database.generated.ts")).toBe("deny");
  expect(file("/a/src/types/database.types.ts")).toBe("allow");
  // Put together here, so that no scanner takes it for a real one.
  expect(file("/a/api/x.ts", `const key = "${"sk_" + "live_"}${"a1".repeat(12)}"`)).toBe("deny");
  expect(file("/a/api/x.ts", "process.env.STRIPE_SECRET_KEY")).toBe("allow");
});

it("reminds of what belongs to a file", () => {
  const topics = (path: string) => remindersFor(path).map(({ topic }) => topic);
  expect(topics("/a/public/locales/cs/rides.json")).toEqual(["texts"]);
  expect(topics("C:\\a\\supabase\\migrations\\1.sql")).toEqual(["migration"]);
  expect(topics("/a/biome.jsonc")).toEqual(["rules"]);
  expect(topics("/a/src/pages/x.tsx")).toEqual([]);
});

it("commit messages follow Conventional Commits", () => {
  for (const good of [
    "feat: add a map",
    "fix(rentals)!: refuse a day\n\nBody",
    "Merge branch 'main' into claude/x",
    'Revert "feat: add a map"',
    "fixup! feat: add a map",
    "# comment\n\nchore: x",
  ]) {
    expect(problem(good), good).toBeNull();
  }
  for (const bad of ["Add a map", "feature: x", "feat:x", `fix: ${"a".repeat(100)}`]) {
    expect(problem(bad), bad).not.toBeNull();
  }
});

describe("migrations", () => {
  const main = ["20260101000000_a.sql", "20260102000000_b.sql", "undated.sql"];

  it("on main stay, and new ones come after them", () => {
    expect(
      problems(
        [
          ["M", "20260101000000_a.sql"],
          ["D", "undated.sql"],
          ["A", "20260101120000_between.sql"],
          ["A", "20260103000000_c.sql"],
          ["A", "20260102000000_b.sql"],
        ],
        main
      )
    ).toEqual([
      expect.stringContaining("20260101000000_a.sql is on main"),
      expect.stringContaining("undated.sql is on main"),
      expect.stringContaining("20260101120000_between.sql has to sort after"),
    ]);
  });

  it("get a real time after the newest", () => {
    const now = new Date("2026-01-02T10:00:00Z");
    expect(nextStamp(main, now)).toBe("20260102100000");
    expect(nextStamp(["20260102230000_z.sql"], now)).toBe("20260103000000");
  });

  it("are loaded into the local database from where the schema ends", () => {
    const schema = "-- after 20260101000000_a.sql\nCREATE SCHEMA public;\nCREATE TABLE x();";
    expect(newerMigrations(schema, main)).toEqual(["20260102000000_b.sql"]);
    expect(loadable(schema)).not.toContain("CREATE SCHEMA");
    expect(loadable(schema)).toContain("CREATE TABLE");
    expect(() => newerMigrations("", main)).toThrow("does not name");
  });

  it("are never loaded into another machine", () => {
    for (const host of [undefined, "", "unix:///var/run/docker.sock", "tcp://localhost:2375"]) {
      expect(isLocalDocker(host)).toBe(true);
    }
    for (const host of ["tcp://10.0.0.1:2375", "ssh://me@localhost.example.com", "tcp://localhost.example.com"]) {
      expect(isLocalDocker(host)).toBe(false);
    }
  });
});

describe("in a repository", () => {
  let root = "";
  // Inside a hook of git these would point to the real repository.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_"))
  );
  const saved = { ...process.env };
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, env });
  const write = (name: string, text: string) => writeFileSync(join(root, name), text);
  const hook = (event: object) => {
    const { stdout, stderr, status } = spawnSync(
      process.execPath,
      [resolve("scripts/agents/hook.mjs")],
      { input: JSON.stringify({ session_id: "s1", cwd: root, ...event }), encoding: "utf8", env }
    );
    expect(stderr).toBe("");
    expect(status).toBe(0);
    return stdout ? JSON.parse(stdout).hookSpecificOutput : null;
  };
  const pass = () => {
    for (const check of ["lint", "format:check", "typecheck", "test"]) {
      remember(check, codeState(root), root);
    }
  };

  beforeEach(() => {
    for (const name of Object.keys(process.env)) {
      if (name.startsWith("GIT_")) {
        delete process.env[name];
      }
    }
    root = mkdtempSync(join(tmpdir(), "dev-scripts-"));
    git("init", "-q", "-b", "claude/x");
    mkdirSync(join(root, "node_modules"));
    write(".gitignore", "node_modules\n");
    write("a.ts", "1");
    git("add", ".");
    git("-c", "user.name=t", "-c", "user.email=t@example.test", "commit", "-qm", "feat: a");
  });
  afterEach(() => {
    Object.assign(process.env, saved);
    rmSync(root, { recursive: true, force: true });
  });

  it("the state follows the content and leaves the index alone", () => {
    const first = codeState(root);
    write("b.md", "text");
    const second = codeState(root);
    expect(second.all).not.toBe(first.all);
    expect(second.code).toBe(first.code);
    expect(String(git("status", "--porcelain"))).toBe("?? b.md\n");
    git("add", "b.md");
    expect(codeState(root)).toEqual(second);
    remember("db:x", second, root);
    expect(hasPassed("db:x", second, "all", root)).toBe(true);
    expect(hasPassed("db:x", first, "all", root)).toBe(false);
    expect(hasPassed("never", first, "all", root)).toBe(false);
  });

  it("the hooks speak at the right moment and only once", () => {
    const stop = { hook_event_name: "Stop", stop_hook_active: false };
    write("b.md", "text");
    const start = hook({ hook_event_name: "SessionStart", source: "startup" });
    expect(start.hookEventName).toBe("SessionStart");
    expect(start.additionalContext).toContain("Branch: claude/x");
    expect(start.additionalContext).toContain("not committed: 1.");
    expect(hook(stop)).toBeNull();

    write("a.ts", "2");
    expect(hook({ ...stop, stop_hook_active: true })).toBeNull();
    expect(hook({ ...stop, background_tasks: [{ id: "1" }] })).toBeNull();
    expect(hook(stop).additionalContext).toContain("npm run check");
    expect(hook(stop)).toBeNull();
    write("a.ts", "3");
    pass();
    expect(hook(stop)).toBeNull();

    const edit = {
      hook_event_name: "PostToolUse",
      tool_name: "Edit",
      tool_input: { file_path: join(root, "biome.jsonc") },
    };
    expect(hook(edit).additionalContext).toContain("quality rules");
    expect(hook(edit)).toBeNull();
  }, 30_000);

  it("the hook answers a command in the form Claude Code reads", () => {
    const run = (command: string) =>
      hook({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command } });
    expect(run("git push --force origin main")).toEqual({
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: expect.stringContaining("main"),
    });
    expect(run("git status")).toBeNull();
  }, 30_000);
});
