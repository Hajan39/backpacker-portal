import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordQueries } from "@/test/query-recorder";

const db = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/settings/supabase", () => ({ supabase: db }));
vi.mock("@/services/notifications/notifications-service", () => ({
  deliverNotifications: vi.fn(),
}));

import { JobsService } from "../jobs-service";

type Who = Parameters<typeof JobsService.updateApplicationStatus>[2];
const user = (id: string) => ({ id }) as NonNullable<Who>;

let calls: unknown[][];
beforeEach(() => {
  const recorded = recordQueries(
    {
      data: { id: "app", applicant_id: "worker", job: { author_id: "boss" } },
      error: null,
    },
    { data: { id: "app" }, error: null }
  );
  calls = recorded.calls;
  db.from.mockImplementation(recorded.from);
});

const changes = () => calls.filter(([name]) => name === "update");

describe("who may change an application", () => {
  it.each([
    ["ACCEPTED", "boss"],
    ["REJECTED", "boss"],
    ["WITHDRAWN", "worker"],
  ] as const)("%s by the %s", async (status, who) => {
    await JobsService.updateApplicationStatus("app", status, user(who));
    expect(changes()).toEqual([["update", { status }]]);
  });

  it.each([
    ["ACCEPTED", "worker"],
    ["REJECTED", "worker"],
    ["WITHDRAWN", "boss"],
    ["ACCEPTED", "stranger"],
    ["WITHDRAWN", "stranger"],
  ] as const)("%s is refused to the %s", async (status, who) => {
    await expect(
      JobsService.updateApplicationStatus("app", status, user(who))
    ).rejects.toThrow();
    expect(changes()).toEqual([]);
  });
});

describe("extending an ad", () => {
  const extendWith = (answer: Record<string, unknown>) => {
    db.from.mockImplementation(recordQueries(answer).from);
    return JobsService.extendJob("job");
  };

  it("says so when nothing was extended", async () => {
    await expect(extendWith({ data: [], error: null })).rejects.toThrow();
    await expect(
      extendWith({ data: null, error: { message: "no" } })
    ).rejects.toThrow();
    await expect(
      extendWith({ data: [{ id: "job" }], error: null })
    ).resolves.toBeUndefined();
  });
});
