import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  errors: [] as ({ message: string } | null)[],
  saved: [] as string[],
  subscribed: 0,
  dropped: 0,
}));
vi.mock("@/settings/supabase", () => ({
  supabase: {
    rpc: (_: string, { p_endpoint }: { p_endpoint: string }) => {
      mock.saved.push(p_endpoint);
      return Promise.resolve({ error: mock.errors.shift() ?? null });
    },
  },
}));

import { enablePush } from "../push-service";

beforeEach(() => {
  Object.assign(mock, { errors: [], saved: [], subscribed: 0, dropped: 0 });
  vi.stubGlobal("Notification", {
    permission: "granted",
    requestPermission: () => Promise.resolve("granted"),
  });
  const pushManager = {
    subscribe: () => {
      mock.subscribed += 1;
      return Promise.resolve({
        endpoint: `address-${mock.subscribed}`,
        unsubscribe: () => {
          mock.dropped += 1;
          return Promise.resolve(true);
        },
      });
    },
  };
  vi.stubGlobal("navigator", {
    userAgent: "test",
    serviceWorker: { ready: Promise.resolve({ pushManager }) },
  });
});
afterEach(() => vi.unstubAllGlobals());

const TAKEN = { message: "Push endpoint belongs to another account" };

describe("switching notifications on", () => {
  it("gets a new address when somebody else had the old one", async () => {
    mock.errors = [TAKEN];
    expect(await enablePush()).toBe("on");
    expect(mock.saved).toEqual(["address-1", "address-2"]);
    expect(mock.dropped).toBe(1);
  });

  it("gives up after the second refusal", async () => {
    mock.errors = [TAKEN, TAKEN];
    await expect(enablePush()).rejects.toThrow("another account");
    expect(mock.dropped).toBe(2);
  });
});
