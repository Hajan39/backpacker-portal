import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";

const gdpr = vi.hoisted(() => ({
  getConsent: vi.fn(),
  hasConsent: vi.fn(),
  saveConsent: vi.fn(),
}));
const analytics = vi.hoisted(() => ({
  initialize: vi.fn(),
  isInitialized: () => false,
  updateConsent: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (_: string, text: string) => text }),
}));
vi.mock("@/contexts/auth/auth-context", () => ({ useAuth: () => ({}) }));
vi.mock("@/services/gdpr/gdpr-service", () => ({
  gdprService: gdpr,
  OPEN_COOKIE_SETTINGS: "open-cookie-settings",
}));
vi.mock("@/services/analytics/analytics-service", () => ({
  analyticsService: analytics,
}));

import { useAnalytics } from "@/hooks/use-analytics";
import CookieBanner from "../cookie-banner";

beforeEach(() => {
  vi.clearAllMocks();
  gdpr.getConsent.mockResolvedValue(null);
  gdpr.saveConsent.mockResolvedValue(undefined);
});

it.each([
  ["Essential only", false],
  ["Accept all", true],
])("%s: analytics %s, saved and in force at once", async (name, allowed) => {
  render(<CookieBanner />);
  fireEvent.click(await screen.findByRole("button", { name }));
  await waitFor(() =>
    expect(screen.queryByRole("button", { name })).not.toBeInTheDocument()
  );
  expect(gdpr.saveConsent).toHaveBeenCalledWith({
    essential: true,
    analytics: allowed,
  });
  expect(analytics.updateConsent.mock.calls).toEqual([[allowed]]);
});

it.each([
  ["Essential only", false],
  ["Accept all", true],
])("%s closes the banner before the server answers", async (name, allowed) => {
  gdpr.saveConsent.mockReturnValue(new Promise(() => undefined));
  render(<CookieBanner />);
  const button = await screen.findByRole("button", { name });
  fireEvent.click(button);
  expect(button).not.toBeInTheDocument();
  expect(analytics.updateConsent.mock.calls).toEqual([[allowed]]);
});

it("closing the banner is not a yes", async () => {
  render(<CookieBanner />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Dismiss cookie banner" })
  );
  expect(gdpr.saveConsent).not.toHaveBeenCalled();
  expect(analytics.updateConsent).not.toHaveBeenCalled();
});

it.each([false, true])(
  "the next visit follows the earlier answer: %s",
  async (allowed) => {
    gdpr.hasConsent.mockResolvedValue(allowed);
    renderHook(() => useAnalytics());
    await waitFor(() =>
      expect(analytics.updateConsent.mock.calls).toEqual([[allowed]])
    );
  }
);
