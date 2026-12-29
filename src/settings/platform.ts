import { SITE } from "./app-addresses";

/**
 * The one place that knows whether this is the website or the app for a phone,
 * and what differs. The app is built with `vite build --mode app`, so in a build
 * of the website `isApp` is a plain `false` and everything behind it is left out.
 * What the app needs from the phone is in src/app. See docs/mobile-app.md.
 */
export const isApp: boolean = import.meta.env.MODE === "app";

/**
 * What only the app can do, loaded when it is needed. Null on the website. The
 * condition stands here a second time on purpose: only so does the build of the
 * website leave these files out.
 */
export const phone =
  import.meta.env.MODE === "app"
    ? {
        start: () => import("@/app/start"),
        parts: () => import("@/app/app-parts"),
        push: () => import("@/app/push"),
        google: () => import("@/app/google"),
        captcha: () => import("@/app/captcha"),
        share: () => import("@/app/share"),
        native: () => import("@/app/portal-native"),
      }
    : null;

type Bridge = { getPlatform: () => string };

/** Set by the phone before the page starts. */
export function platform(): "web" | "android" | "ios" {
  if (!isApp) {
    return "web";
  }
  const { Capacitor } = window as { Capacitor?: Bridge };
  return Capacitor?.getPlatform() === "ios" ? "ios" : "android";
}

/** For links that leave this device: the app has no address of its own. */
export const siteOrigin = (): string => (isApp ? SITE : window.location.origin);

/** The page that is open, as an address for anybody. */
export function siteHref(): string {
  if (!isApp) {
    return window.location.href;
  }
  const { pathname, search, hash } = window.location;
  return SITE + pathname + search + hash;
}

/** A path of our server. The app has none on the phone. */
export const serverUrl = (path: string): string => (isApp ? SITE + path : path);

/** Both stores want a share of what is sold in an app, so nothing is. */
export const hasPaidPromotion = !isApp;

/** No statistics in the app, and so no question about cookies either. */
export const hasAnalytics = !isApp;

/** The administration needs more of the server than the app may call. */
export const hasAdministration = !isApp;

/**
 * Apple asks for an equal way to sign in next to Google, with less data. Until
 * there is one, an iPhone offers e-mail and password only.
 */
export const hasGoogleSignIn = (): boolean => platform() !== "ios";

// Written by the server, or files of the website.
const WEB_ONLY =
  /^\/(?:admin|api|health|index\.md|jobs|llms\.txt|mcp|robots\.txt|sitemap[\w-]*\.xml|\.well-known)(?:[/?#]|$)/;

/** Whether the app has no such page and has to open the website. */
export const isWebOnly = (path: string): boolean => WEB_ONLY.test(path);
