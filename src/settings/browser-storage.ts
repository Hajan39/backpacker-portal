/**
 * Everything the site keeps in the visitor's browser, as the cookie page shows
 * it. The browser tests fail when something is stored that is not listed here.
 * A star stands for the changing part of a name.
 */
export type StoredItem = {
  names: string[];
  where: "localStorage" | "sessionStorage" | "cookie";
  provider: "BackpackerPortal" | "Google";
  purpose:
    | "signIn"
    | "consent"
    | "language"
    | "appearance"
    | "lists"
    | "small"
    | "page"
    | "draft"
    | "analytics";
  duration: "untilSignOut" | "untilCleared" | "untilTabClosed" | "twoYears";
};

export const BROWSER_STORAGE: StoredItem[] = [
  {
    names: ["backpacker-portal-auth", "backpacker-portal-user-state"],
    where: "localStorage",
    provider: "BackpackerPortal",
    purpose: "signIn",
    duration: "untilSignOut",
  },
  {
    names: ["cookie_consents"],
    where: "localStorage",
    provider: "BackpackerPortal",
    purpose: "consent",
    duration: "untilCleared",
  },
  {
    names: ["i18nextLng"],
    where: "localStorage",
    provider: "BackpackerPortal",
    purpose: "language",
    duration: "untilCleared",
  },
  {
    names: ["theme"],
    where: "localStorage",
    provider: "BackpackerPortal",
    purpose: "appearance",
    duration: "untilCleared",
  },
  {
    names: ["bp.savedJobs.v1", "bp.recentJobs.v1"],
    where: "localStorage",
    provider: "BackpackerPortal",
    purpose: "lists",
    duration: "untilCleared",
  },
  {
    names: ["checklist:*", "bp_ref", "bp_pwa_dismissed"],
    where: "localStorage",
    provider: "BackpackerPortal",
    purpose: "small",
    duration: "untilCleared",
  },
  {
    names: ["auth-next-path", "chunk-reload-ts"],
    where: "sessionStorage",
    provider: "BackpackerPortal",
    purpose: "page",
    duration: "untilTabClosed",
  },
  {
    names: ["draft:*"],
    where: "sessionStorage",
    provider: "BackpackerPortal",
    purpose: "draft",
    duration: "untilTabClosed",
  },
  {
    names: ["_ga", "_ga_*"],
    where: "cookie",
    provider: "Google",
    purpose: "analytics",
    duration: "twoYears",
  },
];

/** Only in the apps, on a phone where notifications are on. */
export const APP_STORAGE: StoredItem[] = [
  {
    names: ["bp_app_push"],
    where: "localStorage",
    provider: "BackpackerPortal",
    purpose: "signIn",
    duration: "untilSignOut",
  },
];
