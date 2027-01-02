/**
 * Everything the site keeps in the visitor's browser, as the cookie page shows
 * it. The browser tests fail when something is stored that is not listed here.
 * A star stands for the changing part of a name.
 */
export type StoredItem = {
  names: string[];
  where: "localStorage" | "sessionStorage" | "cookie" | "cache";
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
    | "offline"
    | "analytics";
  duration: "untilSignOut" | "untilCleared" | "untilTabClosed" | "twoYears";
};

export const BROWSER_STORAGE: StoredItem[] = [
  {
    names: [
      "backpacker-portal-auth",
      "backpacker-portal-auth-code-verifier",
      "backpacker-portal-user-state",
    ],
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
    names: ["checklist:*", "bp_ref", "bp_pwa_dismissed", "bp_push_dismissed"],
    where: "localStorage",
    provider: "BackpackerPortal",
    purpose: "small",
    duration: "untilCleared",
  },
  {
    names: ["auth-next-path", "chunk-reload-ts", "tsr-scroll-restoration-*"],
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
    names: ["google-sign-in-started", "google-sign-in-nonce"],
    where: "sessionStorage",
    provider: "BackpackerPortal",
    purpose: "signIn",
    duration: "untilTabClosed",
  },
  {
    names: ["offline-v2"],
    where: "cache",
    provider: "BackpackerPortal",
    purpose: "offline",
    duration: "untilCleared",
  },
  {
    names: ["_ga", "_ga_*"],
    where: "cookie",
    provider: "Google",
    purpose: "analytics",
    duration: "twoYears",
  },
];
