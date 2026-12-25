import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/services/analytics/analytics-service", () => ({
  analyticsService: { trackEvent: vi.fn() },
}));

const browser = (userAgent: string, more: object = {}) =>
  vi.stubGlobal("navigator", { userAgent, maxTouchPoints: 0, ...more });
const load = () => import("../app-install");
let target: EventTarget;

function offer(outcome: string) {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  const prompt = vi.fn(() => Promise.resolve());
  Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome }) });
  target.dispatchEvent(event);
  return { event, prompt };
}

beforeEach(() => {
  vi.resetModules();
  target = new EventTarget();
  vi.stubGlobal("window", target);
  browser("Mozilla/5.0 (Linux; Android 16)");
});
afterEach(() => vi.unstubAllGlobals());

it("asks once and remembers that the app was added", async () => {
  const { getInstallState, installApp } = await load();
  expect(getInstallState()).toBe("manual");
  expect(await installApp()).toBe(false);

  const { event, prompt } = offer("accepted");
  expect(event.defaultPrevented).toBe(true);
  expect(getInstallState()).toBe("ready");
  expect(await installApp()).toBe(true);
  expect(await installApp()).toBe(false);
  expect(prompt).toHaveBeenCalledTimes(1);
  expect(getInstallState()).toBe("installed");
});

it("does not call it installed when the visitor says no", async () => {
  const { getInstallState, installApp } = await load();
  offer("dismissed");
  expect(await installApp()).toBe(false);
  expect(getInstallState()).toBe("manual");
});

it.each([
  ["Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)", 5, "apple"],
  // An iPad, then a real Mac.
  ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5, "apple"],
  ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0, "manual"],
])("knows who gets the steps for Apple: %s, %d", async (agent, touch, state) => {
  browser(agent, { maxTouchPoints: touch });
  expect((await load()).getInstallState()).toBe(state);
});

it("knows it runs from its own icon", async () => {
  browser("Mozilla/5.0 (iPhone)", { standalone: true });
  expect((await load()).getInstallState()).toBe("app");
});
