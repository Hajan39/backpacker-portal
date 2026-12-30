import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  errors: [] as ({ message: string } | null)[],
  saved: [] as string[],
  subscribed: 0,
  dropped: 0,
  /** The key an earlier subscription was made with. */
  before: null as string | null,
}));
vi.mock("@/settings/supabase", () => ({
  supabase: {
    rpc: (_: string, { p_endpoint }: { p_endpoint: string }) => {
      mock.saved.push(p_endpoint);
      return Promise.resolve({ error: mock.errors.shift() ?? null });
    },
  },
}));

vi.stubEnv("VITE_VAPID_PUBLIC_KEY", "bmV3");
const { enablePush, renewPush } = await import("../push-service");

beforeEach(() => {
  Object.assign(mock, { errors: [], saved: [], subscribed: 0, dropped: 0, before: null });
  vi.stubGlobal("Notification", {
    permission: "granted",
    requestPermission: () => Promise.resolve("granted"),
  });
  const drop = () => {
    mock.dropped += 1;
    return Promise.resolve(true);
  };
  const pushManager = {
    getSubscription: () =>
      Promise.resolve(
        mock.before && {
          endpoint: "before",
          options: {
            applicationServerKey: new TextEncoder().encode(mock.before).buffer,
          },
          unsubscribe: drop,
        }
      ),
    subscribe: () => {
      mock.subscribed += 1;
      return Promise.resolve({
        endpoint: `address-${mock.subscribed}`,
        unsubscribe: drop,
      });
    },
  };
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("navigator", {
    userAgent: "test",
    serviceWorker: {
      ready: Promise.resolve({ pushManager }),
      getRegistration: () => Promise.resolve({ pushManager }),
    },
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

describe("after the pair of keys changed", () => {
  it("subscribes again with the new key", async () => {
    mock.before = "old";
    await renewPush();
    // Forgets the old address first, then saves the new one.
    expect(mock.saved).toEqual(["before", "address-1"]);
    expect(mock.dropped).toBe(1);
  });

  it.each(["new", null])("leaves %s as it is", async (before) => {
    mock.before = before;
    await renewPush();
    expect(mock.saved).toEqual([]);
    expect(mock.dropped).toBe(0);
  });

  it("does not ask who has not allowed notifications", async () => {
    mock.before = "old";
    vi.stubGlobal("Notification", { permission: "denied" });
    await renewPush();
    expect(mock.saved).toEqual([]);
  });
});
