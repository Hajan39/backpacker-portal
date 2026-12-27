import { beforeEach, describe, expect, it, vi } from "vitest";

type Layer = { dataLayer?: unknown[] };
const layer = () => ((window as unknown as Layer).dataLayer ?? []) as unknown[];
const commands = () => layer().map((entry) => [...(entry as unknown[])]);
const scripts = () =>
  document.querySelectorAll('script[src*="googletagmanager.com"]').length;

async function service() {
  vi.resetModules();
  const { analyticsService } = await import("./analytics-service");
  analyticsService.initialize("G-TEST");
  return analyticsService;
}

beforeEach(() => {
  (window as unknown as Layer).dataLayer = undefined;
  document.head.innerHTML = "";
});

describe("analytics", () => {
  it("contacts nobody without consent", async () => {
    const analytics = await service();
    analytics.updateConsent(false);
    analytics.trackPageView("/");
    analytics.trackEvent("x");
    expect(layer()).toHaveLength(0);
    expect(scripts()).toBe(0);
  });

  it("reports the landing page once consent is given", async () => {
    const analytics = await service();
    analytics.updateConsent(false);
    analytics.trackPageView("/jobs", "Jobs");
    analytics.updateConsent(true);
    analytics.updateConsent(true);
    expect(scripts()).toBe(1);
    const views = commands().filter((c) => c[1] === "page_view");
    expect(views).toHaveLength(1);
    expect(views[0][2]).toMatchObject({ page_path: "/jobs" });
  });

  it("says nothing about what the visitor searched for", async () => {
    window.history.replaceState(
      null,
      "",
      "/jobs?q=secret&utm_source=flyer&token=abc#key"
    );
    const analytics = await service();
    analytics.updateConsent(true);
    analytics.trackPageView("/jobs", "Jobs");
    const address = `${window.location.origin}/jobs?utm_source=flyer`;
    // Later events take the address from here instead of the address bar.
    expect(commands()).toContainEqual(["set", { page_location: address }]);
    expect(commands().at(-1)?.[2]).toMatchObject({ page_location: address });
    expect(JSON.stringify(commands())).not.toContain("secret");
    window.history.replaceState(null, "", "/");
  });

  it("pushes arguments objects, the only form gtag.js runs", async () => {
    const analytics = await service();
    analytics.updateConsent(true);
    expect(layer().length).toBeGreaterThan(0);
    for (const entry of layer()) {
      expect(Object.prototype.toString.call(entry)).toBe("[object Arguments]");
    }
  });

  it("stops sending events after consent is withdrawn", async () => {
    const analytics = await service();
    analytics.updateConsent(true);
    analytics.updateConsent(false);
    const sent = layer().length;
    analytics.trackEvent("x");
    expect(layer()).toHaveLength(sent);
  });
});
