import { beforeEach, describe, expect, it, vi } from "vitest";

const { addJobs } = vi.hoisted(() => ({ addJobs: vi.fn() }));

vi.mock("@/services/favorites/favorites-service", () => ({
  FavoritesService: { addJobs },
}));

import { mergeGuestSavedJobs } from "@/services/favorites/merge-guest-saved-jobs";
import { RECENT_JOBS_LIMIT, recentJobs, rememberJob } from "../recent-jobs";
import {
  SAVED_JOBS_KEY,
  savedJobs,
  toggleSavedJob,
} from "../saved-jobs-storage";

// The test setup may replace localStorage with stubs; use a real store.
const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  addJobs.mockReset();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
});

describe("guest saved jobs", () => {
  it("saves and removes, newest first, under a versioned key", () => {
    expect(toggleSavedJob("a")).toBe(true);
    toggleSavedJob("b");
    expect(savedJobs.read()).toEqual(["b", "a"]);
    expect(toggleSavedJob("a")).toBe(false);
    expect(store.get(SAVED_JOBS_KEY)).toBe('["b"]');
  });

  it("survives junk and blocked storage", () => {
    store.set(SAVED_JOBS_KEY, "{not json");
    expect(savedJobs.read()).toEqual([]);
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(savedJobs.read()).toEqual([]);
    expect(() => toggleSavedJob("a")).not.toThrow();
  });

  it("merges into the account once and clears the browser", async () => {
    toggleSavedJob("a");
    addJobs.mockResolvedValue(undefined);

    const [first, second] = await Promise.all([
      mergeGuestSavedJobs("user-1"),
      mergeGuestSavedJobs("user-1"),
    ]);
    await mergeGuestSavedJobs("user-1");

    expect([first, second]).toEqual([1, 1]);
    expect(addJobs).toHaveBeenCalledTimes(1);
    expect(addJobs).toHaveBeenCalledWith("user-1", ["a"]);
    expect(savedJobs.read()).toEqual([]);
  });

  it("keeps them when the account write fails", async () => {
    toggleSavedJob("a");
    addJobs.mockRejectedValue(new Error("offline"));

    await expect(mergeGuestSavedJobs("user-1")).rejects.toThrow("offline");
    expect(savedJobs.read()).toEqual(["a"]);
  });
});

describe("recently viewed", () => {
  it("keeps the last few without duplicates", () => {
    for (let index = 0; index < RECENT_JOBS_LIMIT + 2; index += 1) {
      rememberJob({
        id: `${index}`,
        title: "Job",
        company: "",
        location: "",
        country: null,
      });
    }
    rememberJob({ ...recentJobs.read()[3], title: "Again" });

    const jobs = recentJobs.read();
    expect(jobs).toHaveLength(RECENT_JOBS_LIMIT);
    expect(jobs[0].title).toBe("Again");
    expect(new Set(jobs.map((job) => job.id)).size).toBe(RECENT_JOBS_LIMIT);
  });
});
