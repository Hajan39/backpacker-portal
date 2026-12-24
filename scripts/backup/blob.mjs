// Backups in a private store of Vercel Blob. Needs BACKUP_BLOB_TOKEN,
// the read-write token of that store.
//
//   node blob.mjs store backup.tar.age
//   node blob.mjs list
//   node blob.mjs download backups/20270101T014100Z.tar.age backup.tar.age
import { readFile, writeFile } from "node:fs/promises";
import { del, get, list, put } from "@vercel/blob";
import { PREFIX, store } from "./store.mjs";

const IN_PARTS_FROM = 50_000_000;
const token = process.env.BACKUP_BLOB_TOKEN;
if (!token) {
  throw new Error("BACKUP_BLOB_TOKEN is missing");
}

const client = {
  async list() {
    const files = [];
    let cursor;
    do {
      const page = await list({ token, cursor });
      files.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return files;
  },
  // "private" is refused by a public store, so a backup cannot end up in one.
  put: (name, bytes) =>
    put(name, bytes, {
      access: "private",
      token,
      contentType: "application/octet-stream",
      multipart: bytes.length > IN_PARTS_FROM,
    }),
  async read(name) {
    const found = await get(name, {
      access: "private",
      token,
      useCache: false,
    });
    if (!found?.stream) {
      throw new Error("The backup is not in the store");
    }
    return Buffer.from(await new Response(found.stream).arrayBuffer());
  },
  remove: (names) => del(names, { token }),
};

const [action, name, target] = process.argv.slice(2);
if (action === "store" && name) {
  const done = await store(client, await readFile(name));
  console.log(`Stored ${done.name}, removed ${done.removed} old`);
} else if (action === "list") {
  for (const file of await client.list()) {
    if (file.pathname.startsWith(PREFIX)) {
      console.log(`${file.pathname} ${file.size}`);
    }
  }
} else if (action === "download" && name && target) {
  await writeFile(target, await client.read(name), { mode: 0o600 });
} else {
  throw new Error("usage: blob.mjs store FILE | list | download NAME FILE");
}
