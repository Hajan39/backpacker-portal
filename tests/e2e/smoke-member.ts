import type { Page } from "@playwright/test";

/** Somebody signed in, without a server that would know them. */
export const ID = "00000000-0000-4000-8000-000000000009";
export const USER = {
  id: ID,
  aud: "authenticated",
  role: "authenticated",
  email: "owner@example.com",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
};

/** What Supabase answers to a sign-in. */
export function session() {
  const later = Math.floor(Date.now() / 1000) + 3600;
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return {
    access_token: `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: ID, exp: later })}.c2ln`,
    refresh_token: "none",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: later,
    user: USER,
  };
}

/** Before the first page is opened. */
export async function signInMocked(page: Page) {
  await page.route("**/auth/v1/user", (route) => route.fulfill({ json: USER }));
  await page.addInitScript((saved) => {
    localStorage.setItem("backpacker-portal-auth", JSON.stringify(saved));
  }, session());
}
