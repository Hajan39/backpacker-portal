/**
 * Runs npm scripts one after another, stops at the first that fails and writes
 * down what passed for which code. The hooks of git and of coding agents read it.
 *
 *   node scripts/dev/run-checks.mjs lint typecheck test
 *   node scripts/dev/run-checks.mjs --once test    # not again for the same code
 */
import { spawnSync } from "node:child_process";
import { codeState, hasPassed, remember } from "./code-state.mjs";

const once = process.argv.includes("--once");
const checks = process.argv.slice(2).filter((name) => name !== "--once");
if (checks.length === 0) {
  console.error("Name at least one npm script.");
  process.exit(1);
}

const before = codeState();
const done = [];
for (const check of checks) {
  if (once && hasPassed(check, before)) {
    done.push(`${check}: passed before for exactly this code`);
    continue;
  }
  const start = Date.now();
  const { status } = spawnSync("npm", ["run", "--silent", check], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (status !== 0) {
    console.error(`\n${[...done, `${check}: FAILED`].join("\n")}`);
    process.exit(status || 1);
  }
  done.push(`${check}: passed in ${Math.round((Date.now() - start) / 1000)} s`);
  // Somebody may have changed a file meanwhile. Then this proves nothing.
  if (codeState().all === before.all) {
    remember(check, before);
  }
}
console.log(`\n${done.join("\n")}`);
