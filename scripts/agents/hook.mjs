/**
 * Hooks of Claude Code, set in .claude/settings.json. The event comes as JSON on
 * standard input: https://code.claude.com/docs/en/hooks
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { codeState, hasPassed } from "../dev/code-state.mjs";
import { guardCommand, guardFile } from "./guard.mjs";
import { remindersFor } from "./reminders.mjs";

const CHECKS = ["lint", "format:check", "typecheck", "test"];
const UNSAFE = /[^\w-]/g;

const git = (root, ...args) => {
  try {
    return execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trimEnd();
  } catch {
    return null;
  }
};

/** What was said in this session, so that nothing is said twice. */
function session(root, id) {
  const folder = join(root, "node_modules/.cache/agent-sessions");
  const file = join(folder, `${String(id ?? "none").replace(UNSAFE, "")}.json`);
  let notes = {};
  try {
    notes = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    // The first event of the session.
  }
  return {
    notes,
    save(more) {
      if (existsSync(join(root, "node_modules"))) {
        mkdirSync(folder, { recursive: true });
        writeFileSync(file, JSON.stringify({ ...notes, ...more }));
      }
    },
  };
}

const context = (hookEventName, additionalContext) => ({
  hookSpecificOutput: { hookEventName, additionalContext },
});

const EVENTS = {
  SessionStart(input, root) {
    const changed = (git(root, "status", "--porcelain") ?? "")
      .split("\n")
      .filter(Boolean);
    const behind = Number(
      git(root, "rev-list", "--count", "HEAD..origin/main")
    );
    const { notes, save } = session(root, input.session_id);
    if (!notes.start) {
      save({ start: codeState(root).code });
    }
    return context(
      "SessionStart",
      [
        "The rules in AGENTS.md are binding. The AGENTS.md closest to a file applies too: read it before you edit there.",
        `Branch: ${git(root, "branch", "--show-current") || "none"}${behind > 0 ? `, ${behind} commits behind origin/main` : ""}.`,
        changed.length > 0
          ? `Files with changes that are not committed: ${changed.length}. They may belong to somebody else: keep them.`
          : "No uncommitted changes.",
        ...(existsSync(join(root, "node_modules"))
          ? []
          : ["Dependencies are missing: run `npm ci`."]),
        "Before you finish run `npm run check`, read your diff and report what ran and what did not.",
      ].join("\n")
    );
  },

  PreToolUse({ tool_name: tool, tool_input: given = {} }, root) {
    const isOnMain = (name) =>
      git(root, "cat-file", "-e", `origin/main:supabase/migrations/${name}`) !==
      null;
    const found =
      typeof given.command === "string"
        ? guardCommand(given.command, {
            branch: git(root, "branch", "--show-current") ?? "",
            isOnMain,
          })
        : guardFile(
            given.file_path ?? given.notebook_path ?? "",
            isOnMain,
            // A test of the guard has to be able to name what it looks for.
            tool === "Write" ? given.content : given.new_string
          );
    return found
      ? {
          hookSpecificOutput: {
            hookEventName: "PreToolUse",
            permissionDecision: found.decision,
            permissionDecisionReason: found.reason,
          },
        }
      : null;
  },

  PostToolUse({ tool_input: given = {}, session_id: id }, root) {
    const { notes, save } = session(root, id);
    const said = notes.said ?? [];
    const fresh = remindersFor(given.file_path ?? "").filter(
      ({ topic }) => !said.includes(topic)
    );
    if (fresh.length === 0) {
      return null;
    }
    save({ said: [...said, ...fresh.map(({ topic }) => topic)] });
    return context("PostToolUse", fresh.map(({ text }) => text).join("\n"));
  },

  Stop(input, root) {
    // Going on because of this hook, or waiting for something in the background.
    if (input.stop_hook_active || input.background_tasks?.length > 0) {
      return null;
    }
    const { notes, save } = session(root, input.session_id);
    const state = codeState(root);
    if (
      !notes.start ||
      state.code === notes.start ||
      state.code === notes.reminded ||
      CHECKS.every((check) => hasPassed(check, state, "code", root))
    ) {
      return null;
    }
    save({ reminded: state.code });
    return context(
      "Stop",
      "The code changed and `npm run check` has not passed for it. Run it, or say plainly in your report which checks did not run or failed and why. Do not claim a result you have not seen. Read `git diff` before you finish."
    );
  },
};

const input = JSON.parse(readFileSync(0, "utf8"));
// In a worktree the project folder stays the old one, cwd is where the work is.
const root =
  git(input.cwd ?? process.cwd(), "rev-parse", "--show-toplevel") ??
  process.cwd();
const output = EVENTS[input.hook_event_name]?.(input, root);
if (output) {
  console.log(JSON.stringify(output));
}
