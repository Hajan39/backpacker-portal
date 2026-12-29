import { afterEach, expect, it, vi } from "vitest";

async function load(mode: string) {
  vi.resetModules();
  vi.stubEnv("MODE", mode);
  return import("./platform");
}
afterEach(() => {
  vi.unstubAllEnvs();
  Reflect.deleteProperty(window, "Capacitor");
});

it("leaves the website as it was", async () => {
  const web = await load("production");
  Object.assign(window, { Capacitor: { getPlatform: () => "ios" } });
  expect(web).toMatchObject({
    isApp: false,
    phone: null,
    hasPaidPromotion: true,
    hasAnalytics: true,
    hasAdministration: true,
  });
  expect(web.platform()).toBe("web");
  expect(web.hasGoogleSignIn()).toBe(true);
  expect(web.serverUrl("/api/notify")).toBe("/api/notify");
  expect(web.siteOrigin()).toBe(window.location.origin);
  expect(web.siteHref()).toBe(window.location.href);
});

it("gives the app the address of the website and hides what it may not do", async () => {
  const app = await load("app");
  const phone = { getPlatform: () => "android" };
  Object.assign(window, { Capacitor: phone });
  expect(app).toMatchObject({
    isApp: true,
    hasPaidPromotion: false,
    hasAnalytics: false,
    hasAdministration: false,
  });
  expect(app.serverUrl("/api/notify")).toBe("https://www.backpackerportal.com/api/notify");
  expect(app.siteOrigin()).toBe("https://www.backpackerportal.com");
  expect(app.siteHref()).toMatch(/^https:\/\/www\.backpackerportal\.com\//);
  expect(app.hasGoogleSignIn()).toBe(true);
  phone.getPlatform = () => "ios";
  expect(app.platform()).toBe("ios");
  expect(app.hasGoogleSignIn()).toBe(false);
});

it("knows what only the website has", async () => {
  const { isWebOnly } = await load("app");
  for (const path of ["/admin", "/admin/faq", "/api/x", "/jobs/in/australia", "/mcp", "/health?a", "/sitemap.xml", "/.well-known/x"]) {
    expect(isWebOnly(path), path).toBe(true);
  }
  for (const path of ["/", "/marketplace/jobs", "/administration", "/me/jobs", "/healthy"]) {
    expect(isWebOnly(path), path).toBe(false);
  }
});
