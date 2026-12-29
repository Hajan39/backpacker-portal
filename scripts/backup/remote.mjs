// Backups in ~/backups of a host with SSH, behind gate.sh. Needs three
// variables, see setup-store.sh: BACKUP_SSH_ADDRESS (user@host:port),
// BACKUP_SSH_KEY and BACKUP_SSH_KNOWN_HOSTS.
//
//   node remote.mjs store backup.tar.age
//   node remote.mjs list
//   node remote.mjs download 20270101T014100Z.tar.age backup.tar.age
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { store } from "./store.mjs";

const ADDRESS = /^([\w.-]+@[\w.-]+):(\d+)$/;
const LINE = /^(\d+) (\S+)$/;

function setting(name) {
  const value = process.env[name]?.replaceAll("\r", "").trim();
  if (!value) {
    throw new Error(`${name} is missing`);
  }
  return value;
}

const [, login, port] = setting("BACKUP_SSH_ADDRESS").match(ADDRESS) ?? [];
if (!login) {
  throw new Error("BACKUP_SSH_ADDRESS has to be user@host:port");
}
const folder = mkdtempSync(join(tmpdir(), "backup-"));
process.on("exit", () => rmSync(folder, { recursive: true, force: true }));
const file = (name, content) => {
  const path = join(folder, name);
  writeFileSync(path, `${content}\n`, { mode: 0o600 });
  return path;
};
const key = file("key", setting("BACKUP_SSH_KEY"));
const known = file("known_hosts", setting("BACKUP_SSH_KNOWN_HOSTS"));

const OPTIONS = [
  "BatchMode=yes",
  "IdentitiesOnly=yes",
  // Only the host the owner has seen gets the backup.
  "StrictHostKeyChecking=yes",
  `UserKnownHostsFile="${known}"`,
  "ConnectTimeout=20",
  "ServerAliveInterval=15",
].flatMap((option) => ["-o", option]);

/** Asks gate.sh on the host and returns what it answers. */
function ask(command, input) {
  return new Promise((resolve, reject) => {
    const ssh = spawn(
      "ssh",
      ["-T", "-i", key, "-p", port, ...OPTIONS, login, command],
      { stdio: ["pipe", "pipe", "inherit"] }
    );
    const parts = [];
    ssh.stdout.on("data", (part) => parts.push(part));
    ssh.stdin.on("error", () => {
      // A refusal closes the pipe early; the exit code tells.
    });
    ssh.on("error", reject);
    ssh.on("close", (code) =>
      code === 0
        ? resolve(Buffer.concat(parts))
        : reject(new Error(`The host refused or was not reached (${code})`))
    );
    ssh.stdin.end(input);
  });
}

const client = {
  async list() {
    const lines = (await ask("list")).toString().split("\n").filter(Boolean);
    return lines.map((line) => {
      const [, size, name] = line.match(LINE) ?? [];
      if (!name) {
        throw new Error("The host answered something else than a list");
      }
      return { name, size: Number(size) };
    });
  },
  put: (name, bytes) => ask(`put ${name} ${bytes.length}`, bytes),
  read: (name) => ask(`get ${name}`),
  async remove(names) {
    for (const name of names) {
      await ask(`remove ${name}`);
    }
  },
};

const [action, name, target] = process.argv.slice(2);
if (action === "store" && name) {
  const done = await store(client, await readFile(name));
  console.log(`Stored ${done.name}, removed ${done.removed} old`);
} else if (action === "list") {
  const files = await client.list();
  for (const { name: stored, size } of files) {
    console.log(`${stored} ${size}`);
  }
  console.log(`${files.length} backups`);
} else if (action === "download" && name && target) {
  await writeFile(target, await client.read(name), { mode: 0o600 });
} else {
  throw new Error("usage: remote.mjs store FILE | list | download NAME FILE");
}
