// Which backups to keep, and how a new one gets to the store. The store itself
// comes from blob.mjs, so that this can be tested without one.
import { createHash } from "node:crypto";

export const PREFIX = "backups/";
const NAME = /^backups\/\d{8}T\d{6}Z\.tar\.age$/;

export const LIMITS = {
  /** The newest ones, the new one included. */
  keep: 3,
  /**
   * The free plan of Vercel has 1 GB, and whoever exceeds it cannot reach their
   * files for 30 days. That must not happen to backups, so it stops before.
   */
  maxTotal: 800_000_000,
};

export const nameFor = (time) =>
  `${PREFIX}${time.toISOString().replace(/[-:]|\.\d+/g, "")}.tar.age`;

/** The backups that go once a new one of this size is safe. */
export function outdated(stored, size, limits = LIMITS) {
  // For a moment the new one is there together with all the old ones.
  const total = stored.reduce((sum, file) => sum + file.size, size);
  if (total > limits.maxTotal) {
    throw new Error(
      `No room: with this backup the store would hold ${total} bytes, the limit is ${limits.maxTotal}. Nothing was sent.`
    );
  }
  return stored
    .map(({ pathname }) => pathname)
    .filter((pathname) => NAME.test(pathname))
    .sort()
    .reverse()
    .slice(limits.keep - 1);
}

const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** Old backups go only once the new one has been read back and is the same. */
export async function store(client, bytes, now = new Date(), limits = LIMITS) {
  const old = outdated(await client.list(), bytes.length, limits);
  const name = nameFor(now);
  await client.put(name, bytes);
  if (hash(await client.read(name)) !== hash(bytes)) {
    throw new Error("The stored backup differs from the one that was sent");
  }
  if (old.length > 0) {
    await client.remove(old);
  }
  return { name, removed: old.length };
}
