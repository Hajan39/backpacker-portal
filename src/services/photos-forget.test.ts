import { beforeEach, expect, it, vi } from "vitest";

const removed = vi.hoisted(() => ({ calls: [] as [string, string[]][] }));
const report = vi.hoisted(() => vi.fn());
const answer = vi.hoisted(() => ({ error: null as Error | null }));
vi.mock("@/settings/supabase", () => ({
  supabase: {
    storage: {
      from: (bucket: string) => ({
        remove: async (paths: string[]) => {
          removed.calls.push([bucket, paths]);
          return answer;
        },
      }),
    },
  },
}));
vi.mock("@/settings/sentry", () => ({
  SentryUtils: { captureException: report },
}));

import { forgetPhotos } from "./photos-service";

const SITE = "https://x.supabase.co/storage/v1/object/public";

beforeEach(() => {
  removed.calls = [];
  answer.error = null;
  report.mockClear();
});

it("deletes the files of what is no longer shown, and only ours", async () => {
  await forgetPhotos(
    [
      `${SITE}/profiles/ann/a.jpg`,
      `${SITE}/profiles/ann/stays.jpg`,
      `${SITE}/listings/ann/old%20photo.jpg?v=1`,
      "https://lh3.googleusercontent.com/a/me",
      "",
    ],
    [`${SITE}/profiles/ann/stays.jpg`]
  );
  expect(removed.calls).toEqual([
    ["profiles", ["ann/a.jpg"]],
    ["listings", ["ann/old photo.jpg"]],
  ]);
});

it("reports a file that stayed, and does not undo what was done", async () => {
  answer.error = new Error("down");
  await expect(
    forgetPhotos([`${SITE}/profiles/ann/a.jpg`])
  ).resolves.toBeUndefined();
  expect(report).toHaveBeenCalled();
});
