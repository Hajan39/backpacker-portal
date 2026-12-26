import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke tests against the production build with Supabase mocked in the browser.
 * No secrets and no live data, so they are deterministic and safe on any PR.
 *
 * PW_CHROMIUM_PATH: optional local override for a preinstalled browser.
 * PW_PORT: another port, when something else runs on this one.
 */
const PORT = Number(process.env.PW_PORT ?? 4174);
const executablePath = process.env.PW_CHROMIUM_PATH;

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "smoke-*.spec.ts",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
    screenshot: "only-on-failure",
    // The old service worker must never sit between the test and its mocks.
    serviceWorkers: "block",
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      VITE_SUPABASE_URL: "https://mock-project.supabase.co",
      VITE_SUPABASE_ANON_KEY: "mock-anon-key",
      VITE_SENTRY_DSN: "",
      VITE_VAPID_PUBLIC_KEY: "mock-public-key",
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
