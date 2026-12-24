// @vitest-environment node
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript, run by Node without a build
import { LIMITS, nameFor, outdated, store } from "../backup/store.mjs";

const NOW = new Date("2027-03-01T01:41:07.123Z");
const bytes = Buffer.from("encrypted");
const ago = (days: number) =>
  nameFor(new Date(NOW.getTime() - days * 86_400_000)) as string;
const backups = (days: number[], size = 10) =>
  days.map((day) => ({ pathname: ago(day), size }));

/** A store in memory that keeps a diary. */
function memory(files: { pathname: string; size: number }[], damage = false) {
  const diary: string[] = [];
  let sent = Buffer.alloc(0);
  return {
    diary,
    client: {
      list: async () => files,
      put: async (name: string, content: Buffer) => {
        sent = content;
        diary.push(`put ${name}`);
      },
      read: async () => (damage ? sent.subarray(1) : sent),
      remove: async (names: string[]) => {
        diary.push(...names.map((name) => `remove ${name}`));
      },
    },
  };
}

describe("keeping backups", () => {
  it("names them by time, so that they sort", () => {
    expect(nameFor(NOW)).toBe("backups/20270301T014107Z.tar.age");
  });

  it("keeps the newest three, however old they are", () => {
    expect(outdated(backups([1, 3, 2]), 10)).toEqual([ago(3)]);
    expect(outdated(backups([90, 91]), 10)).toEqual([]);
    expect(outdated(backups([1, 2, 3, 4]), 10)).toEqual([ago(3), ago(4)]);
  });

  it("counts other files, but never removes them", () => {
    const other = { pathname: "backups/notes.txt", size: 10 };
    expect(outdated([other, ...backups([1, 2])], 10)).toEqual([]);
    other.size = LIMITS.maxTotal;
    expect(() => outdated([other], 10)).toThrow("No room");
  });

  it("stays under the limit of the free plan", () => {
    const size = LIMITS.maxTotal / 4;
    expect(outdated(backups([1, 2, 3], size), size)).toEqual([ago(3)]);
    expect(() => outdated(backups([1, 2, 3], size), size + 1)).toThrow(
      "No room"
    );
  });
});

describe("storing a backup", () => {
  it("removes the oldest only after the new one is safe", async () => {
    const { client, diary } = memory(backups([1, 2, 3]));
    await store(client, bytes, NOW);
    expect(diary).toEqual([`put ${nameFor(NOW)}`, `remove ${ago(3)}`]);
  });

  it("removes nothing when the stored one is damaged", async () => {
    const { client, diary } = memory(backups([1, 2, 3]), true);
    await expect(store(client, bytes, NOW)).rejects.toThrow("differs");
    expect(diary).toEqual([`put ${nameFor(NOW)}`]);
  });

  it("sends and removes nothing when there is no room", async () => {
    const { client, diary } = memory(backups([1, 2, 3], LIMITS.maxTotal / 3));
    await expect(store(client, bytes, NOW)).rejects.toThrow("No room");
    expect(diary).toEqual([]);
  });
});
