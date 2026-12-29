// @vitest-environment node
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

const GATE = resolve(import.meta.dirname, "../backup/gate.sh");
const NAME = "20270301T014107Z.tar.age";
let home = "";
const kept = () => readdirSync(join(home, "backups"));

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "gate-"));
  mkdirSync(join(home, "backups"));
  writeFileSync(join(home, "secret.txt"), "secret");
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

/** As the SSH server of the host calls it. */
function ask(command: string, input = "") {
  const { status, stdout } = spawnSync("sh", [GATE], {
    env: { PATH: process.env.PATH, HOME: home, SSH_ORIGINAL_COMMAND: command },
    input,
    encoding: "utf8",
  });
  return { ok: status === 0, stdout };
}

it("keeps, lists, returns and removes a backup", () => {
  expect(ask(`put ${NAME} 5`, "bytes").ok).toBe(true);
  expect(ask("list").stdout).toBe(`5 ${NAME}\n`);
  expect(ask(`get ${NAME}`).stdout).toBe("bytes");
  expect(ask(`remove ${NAME}`).ok).toBe(true);
  expect(kept()).toEqual([]);
});

it("keeps nothing of a transfer that broke off", () => {
  expect(ask(`put ${NAME} 9`, "bytes").ok).toBe(false);
  expect(kept()).toEqual([]);
});

it("does not overwrite a backup", () => {
  ask(`put ${NAME} 5`, "bytes");
  expect(ask(`put ${NAME} 5`, "other").ok).toBe(false);
  expect(readFileSync(join(home, "backups", NAME), "utf8")).toBe("bytes");
});

it.each([
  "",
  "sh",
  "cat ../secret.txt",
  "get ../secret.txt",
  "get ../../20270301T014107Z.tar.age",
  "get gate.sh",
  "remove *",
  "remove gate.sh",
  `get ${NAME}; cat ../secret.txt`,
  `get $(cat ../secret.txt)`,
  `put ../.ssh/authorized_keys 3`,
  `list\ncat ../secret.txt`,
])("refuses everything else: %j", (command) => {
  writeFileSync(join(home, "backups", "gate.sh"), "gate");
  const answer = ask(command, "abc");
  expect(answer.ok).toBe(false);
  expect(answer.stdout).not.toContain("secret");
  expect(kept()).toEqual(["gate.sh"]);
});
