import { useSyncExternalStore } from "react";
import { analyticsService } from "@/services/analytics/analytics-service";
import { isApp } from "@/settings/platform";

// `beforeinstallprompt` is not in the standard DOM lib types.
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * - `app`: this page already runs from its own icon
 * - `installed`: it was added a moment ago, this is still the browser
 * - `ready`: the browser lets us ask
 * - `apple`: only the visitor can add it, through the share menu
 * - `manual`: only the visitor can add it, through the browser menu
 */
export type InstallState = "app" | "installed" | "ready" | "apple" | "manual";

const APPLE_MOBILE = /iPhone|iPad|iPod/;

/** An iPad introduces itself as a Mac, but no Mac has a touch screen. */
export const isAppleMobile = (): boolean =>
  APPLE_MOBILE.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

const isInstalled = (): boolean =>
  isApp ||
  window.matchMedia?.("(display-mode: standalone)").matches === true ||
  // Safari on iPhone
  (navigator as { standalone?: boolean }).standalone === true;

let question: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => {
  for (const listener of listeners) {
    listener();
  }
};

// The browser asks once, soon after the start, so nobody may miss it.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  question = event as InstallEvent;
  changed();
});
window.addEventListener("appinstalled", () => {
  question = null;
  installed = true;
  analyticsService.trackEvent("pwa_install", { outcome: "installed" });
  changed();
});

export function getInstallState(): InstallState {
  if (isInstalled()) {
    return "app";
  }
  if (installed) {
    return "installed";
  }
  if (question) {
    return "ready";
  }
  return isAppleMobile() ? "apple" : "manual";
}

export const useInstallState = (): InstallState =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getInstallState);

/** Call from a click. True when the visitor agreed. */
export async function installApp(): Promise<boolean> {
  const event = question;
  if (!event) {
    return false;
  }
  // One event can ask only once.
  question = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  analyticsService.trackEvent("pwa_install", { outcome });
  installed ||= outcome === "accepted";
  changed();
  return outcome === "accepted";
}
