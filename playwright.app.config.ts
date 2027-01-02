import { defineConfig } from "@playwright/test";
import smoke from "./playwright.smoke.config";

/**
 * The build for the apps (`npm run build:app`) in a browser that behaves like a
 * phone: Capacitor is mocked in tests/e2e/app-phone.ts, which also hands out the
 * files, so no server runs.
 */
export default defineConfig({
  ...smoke,
  testMatch: "app-*.spec.ts",
  globalSetup: "./tests/e2e/app-build.ts",
  webServer: undefined,
  use: {
    ...smoke.use,
    baseURL: "https://localhost",
    viewport: { width: 390, height: 800 },
    hasTouch: true,
  },
  projects: [{ name: "app" }],
});
