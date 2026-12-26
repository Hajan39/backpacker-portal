/**
 * Checks the subject of a commit: Conventional Commits, see AGENTS.md.
 *
 *   node scripts/dev/commit-msg.mjs .git/COMMIT_EDITMSG
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const TYPES = "feat|fix|refactor|test|docs|chore|perf|ci|build|style|revert";
const SUBJECT = new RegExp(`^(${TYPES})(\\([a-z0-9./-]+\\))?!?: \\S`);
// Written by git itself, or folded into another commit before anybody sees them.
const BY_GIT = /^(Merge |Revert "|Reapply "|fixup! |squash! |amend! )/;
const COMMENT = /^#/;
const MOST = 100;

/** What is wrong with a message, or null. */
export function problem(message) {
  const subject = message
    .split("\n")
    .find((line) => line.trim() !== "" && !COMMENT.test(line));
  if (subject === undefined) {
    return null; // Git refuses an empty message by itself.
  }
  if (BY_GIT.test(subject)) {
    return null;
  }
  if (!SUBJECT.test(subject)) {
    return `"${subject}" does not start with a type. Use for example "feat: add a map of hostels" or "fix(rentals): refuse a day that is taken". Types: ${TYPES.replaceAll("|", ", ")}.`;
  }
  return subject.length > MOST
    ? `The subject has ${subject.length} characters, at most ${MOST} are allowed. Put the rest into the body.`
    : null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const found = problem(readFileSync(process.argv[2], "utf8"));
  if (found) {
    console.error(found);
    process.exit(1);
  }
}
