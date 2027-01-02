import { existsSync } from "node:fs";
import { extname, join } from "node:path";
import type { Page } from "@playwright/test";
import { mockSite } from "./smoke-helpers";

const FILES = "dist-app";
export const SITE = "https://www.backpackerportal.com";

/** What the app asked the phone for: "Plugin.method", and with what. */
export type Call = [name: string, options: Record<string, unknown> | null];
type Phone = {
  calls: Call[];
  tell: (event: string, data: unknown) => void;
};
type MockedWindow = Window & { phone: Phone };

const METHODS: Record<string, string[]> = {
  App: ["getLaunchUrl", "minimizeApp"],
  Browser: ["open", "close"],
  Filesystem: ["writeFile"],
  Keyboard: ["setAccessoryBarVisible"],
  PortalNative: ["print", "forgetPushToken"],
  PushNotifications: [
    "checkPermissions",
    "requestPermissions",
    "register",
    "unregister",
    "createChannel",
  ],
  Share: ["share"],
  SplashScreen: ["hide"],
  SystemBars: ["setStyle"],
};

/**
 * The page inside the app: its files, its address and a bridge that answers.
 * Everything else is stopped, as in the smoke tests of the website.
 */
export async function openInApp(
  page: Page,
  options: {
    path?: string;
    phone?: "android" | "ios";
    startedBy?: string;
    /** New tokens of Firebase, one for each registration. */
    tokens?: string[];
  } = {}
): Promise<void> {
  await mockSite(page);
  await page.route("https://localhost/**", (route) => {
    const { pathname } = new URL(route.request().url());
    const file = join(FILES, decodeURIComponent(pathname));
    // Like the phone: every address without a file of its own is a page.
    return route.fulfill({
      path:
        extname(pathname) && existsSync(file)
          ? file
          : join(FILES, "index.html"),
    });
  });
  await page.addInitScript(
    ({ methods, phone, startedBy, tokens }) => {
      const listeners: Record<string, ((data: unknown) => void)[]> = {};
      const calls: Call[] = [];
      let allowed = "prompt";
      const tell = (event: string, data: unknown) => {
        for (const listener of listeners[event] ?? []) {
          listener(data);
        }
      };
      const answers: Record<string, () => unknown> = {
        "App.getLaunchUrl": () => (startedBy ? { url: startedBy } : null),
        "Filesystem.writeFile": () => ({ uri: "file:///cache/data.json" }),
        "PushNotifications.checkPermissions": () => ({ receive: allowed }),
        "PushNotifications.requestPermissions": () => {
          allowed = "granted";
          return { receive: allowed };
        },
        "PushNotifications.register": () => {
          const value = tokens.shift();
          setTimeout(() => tell("PushNotifications.registration", { value }));
          return null;
        },
      };
      Object.assign(window, {
        phone: { calls, tell },
        ...(phone === "android"
          ? { androidBridge: {} }
          : { webkit: { messageHandlers: { bridge: {} } } }),
        Capacitor: {
          PluginHeaders: Object.entries(methods).map(([name, own]) => ({
            name,
            methods: [
              { name: "addListener", rtype: "callback" },
              { name: "removeListener", rtype: "promise" },
              ...own.map((method) => ({ name: method, rtype: "promise" })),
            ],
          })),
          nativePromise: (
            plugin: string,
            method: string,
            data?: Record<string, unknown>
          ) => {
            const name = `${plugin}.${method}`;
            calls.push([name, data ?? null]);
            return Promise.resolve(answers[name]?.() ?? undefined);
          },
          nativeCallback: (
            plugin: string,
            _method: string,
            { eventName }: { eventName: string },
            callback: (data: unknown) => void
          ) => {
            const event = `${plugin}.${eventName}`;
            listeners[event] = [...(listeners[event] ?? []), callback];
            return Promise.resolve(event);
          },
        },
      });
    },
    {
      methods: METHODS,
      phone: options.phone ?? "android",
      startedBy: options.startedBy ?? "",
      tokens: options.tokens ?? [],
    }
  );
  await page.goto(options.path ?? "/");
  await page.waitForFunction(() => document.documentElement.dataset.app);
}

export const callsTo = (page: Page, name: string): Promise<Call[1][]> =>
  page.evaluate(
    (wanted) =>
      (window as unknown as MockedWindow).phone.calls
        .filter(([called]) => called === wanted)
        .map(([, data]) => data),
    name
  );

/** Something the phone tells the app, such as "App.backButton". */
export const tell = (page: Page, event: string, data: unknown = {}) =>
  page.evaluate(
    ([name, value]) =>
      (window as unknown as MockedWindow).phone.tell(name as string, value),
    [event, data] as const
  );
