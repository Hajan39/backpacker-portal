import { defineConfig, devices } from "@playwright/test";

/**
 * Signed-in flows against a throwaway Supabase (scripts/e2e/start-supabase.sh).
 * Never point this at the live project: the tests create accounts and data.
 */
const PORT = 4175;
const executablePath = process.env.PW_CHROMIUM_PATH;
const backend = process.env.VITE_SUPABASE_URL ?? "";

if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(backend)) {
  throw new Error("VITE_SUPABASE_URL must be a local Supabase for these tests");
}

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "signed-in*.spec.ts",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  workers: 3,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: "en-GB",
    trace: "off",
    serviceWorkers: "block",
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { VITE_SENTRY_DSN: "", VITE_PASSKEYS: "1" },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
