import { execFileSync } from "node:child_process";

/** Builds the app once before its tests, with the settings of nobody. */
export default function buildApp(): void {
  execFileSync("npm", ["run", "build:app"], {
    stdio: ["ignore", "ignore", "inherit"],
    env: {
      ...process.env,
      VITE_SUPABASE_URL: "https://mock-project.supabase.co",
      VITE_SUPABASE_ANON_KEY: "mock-anon-key",
      VITE_SENTRY_DSN: "",
      VITE_TURNSTILE_SITE_KEY: "",
      VITE_APP_PUSH: "android,ios",
    },
  });
}
