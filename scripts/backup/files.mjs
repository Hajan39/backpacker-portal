// Copies the files of Supabase Storage from a list (files.sql) to a folder and
// back. On disk each is named after a hash, so no name can leave the folder.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const AT_ONCE = 8;
const TRIES = 3;
const TIMEOUT_MS = 60_000;

const [action, list, folder] = process.argv.slice(2);
const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
if (!(url && key && folder && ["download", "upload"].includes(action))) {
  throw new Error("usage: files.mjs download|upload files.jsonl folder");
}

const files = (await readFile(list, "utf8"))
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));
const onDisk = ({ bucket, name }) =>
  join(folder, createHash("sha256").update(`${bucket}/${name}`).digest("hex"));

async function request(file, init) {
  const path = [file.bucket, ...file.name.split("/")]
    .map(encodeURIComponent)
    .join("/");
  for (let attempt = 1; ; attempt += 1) {
    let problem;
    try {
      const response = await fetch(`${url}/storage/v1/object/${path}`, {
        ...init,
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          ...init.headers,
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) {
        return Buffer.from(await response.arrayBuffer());
      }
      problem = `HTTP ${response.status}`;
    } catch (error) {
      problem = error.name;
    }
    if (attempt === TRIES) {
      // The name may contain the id of a member; the log is public.
      throw new Error(`A file in "${file.bucket}" failed: ${problem}`);
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
}

const copy = {
  download: async (file) => writeFile(onDisk(file), await request(file, {})),
  upload: async (file) =>
    request(file, {
      method: "POST",
      headers: {
        "Content-Type": file.type ?? "application/octet-stream",
        "Cache-Control": file.cache ?? "max-age=3600",
      },
      body: await readFile(onDisk(file)),
    }),
}[action];

const waiting = [...files];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let file = waiting.shift(); file; file = waiting.shift()) {
      await copy(file);
    }
  })
);
console.log(`${action}: ${files.length} files`);
