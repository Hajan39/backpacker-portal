/** Where the website lives. The pages of the app come from the phone. */
export const SITE = "https://www.backpackerportal.com";

/** Name of the app in both stores, and the scheme for the way back from Google. */
export const APP_ID = "com.backpackerportal.app";

/**
 * Pages that open in the app when somebody taps a link to the website. The
 * manifest of Android and /.well-known/apple-app-site-association list the same;
 * tests/unit/app-links.test.ts compares them.
 */
export const APP_PATHS = [
  "/auth/",
  "/community",
  "/employers",
  "/guides",
  "/marketplace",
  "/me/",
  "/questions",
  "/rides",
  "/travel",
  "/trip",
  "/users/",
] as const;
