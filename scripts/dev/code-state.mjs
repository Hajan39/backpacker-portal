/**
 * Which code a check passed for. The state is made from the content of all files
 * git would commit, so it stays the same when the code is only committed.
 */
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const RESULTS = "node_modules/.cache/checks";
const TEXT_ONLY = /\.md$/;

/** `all` covers every file, `code` leaves out documents. */
export function codeState(root = process.cwd()) {
  const git = (args, env = {}) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
      env: { ...process.env, ...env },
    });
  // A copy of the index and objects of its own: nothing in the repository moves.
  const temporary = join(tmpdir(), `code-state-${randomUUID()}`);
  mkdirSync(temporary);
  try {
    const path = (name) =>
      resolve(root, git(["rev-parse", "--git-path", name]).trim());
    const index = join(temporary, "index");
    if (existsSync(path("index"))) {
      copyFileSync(path("index"), index);
      // A newer index would make git trust an edit from the same second.
      const { mtimeMs } = statSync(path("index"));
      const second = Math.floor(mtimeMs / 1000);
      utimesSync(index, second, second);
    }
    const env = {
      GIT_INDEX_FILE: index,
      GIT_OBJECT_DIRECTORY: temporary,
      GIT_ALTERNATE_OBJECT_DIRECTORIES: path("objects"),
    };
    git(["add", "--all", "--", ":/"], env);
    const files = git(["ls-files", "--stage", "--full-name", ":/"], env)
      .trimEnd()
      .split("\n");
    const hash = (lines) =>
      createHash("sha256").update(lines.join("\n")).digest("hex");
    return {
      all: hash(files),
      code: hash(files.filter((file) => !TEXT_ONLY.test(file))),
    };
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

const file = (check, root) => join(root, RESULTS, check.replaceAll(":", "-"));

export function remember(check, state, root = process.cwd()) {
  mkdirSync(join(root, RESULTS), { recursive: true });
  writeFileSync(file(check, root), JSON.stringify(state));
}

/** Did this check pass for exactly this code? */
export function hasPassed(check, state, part = "all", root = process.cwd()) {
  try {
    return (
      JSON.parse(readFileSync(file(check, root), "utf8"))[part] === state[part]
    );
  } catch {
    return false; // Never run here.
  }
}
