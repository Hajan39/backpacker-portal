import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { recordQueries } from "@/test/query-recorder";

const db = vi.hoisted(() => ({
  from: vi.fn(),
  auth: { getSession: vi.fn() },
}));
vi.mock("@/settings/supabase", () => ({ supabase: db }));

import { requireAdmin, requireAuth } from "./auth-guards";

const signedIn = (session: unknown) =>
  db.auth.getSession.mockResolvedValue({ data: { session } });
const role = (name: string | null) =>
  db.from.mockImplementation(
    recordQueries({ data: name && { role: name }, error: null }).from
  );

/** Where a guard sends the visitor; undefined when it lets them in. */
async function sentTo(guard: Promise<unknown>) {
  const result = guard.then(
    () => undefined,
    (thrown) => thrown.options ?? thrown
  );
  await vi.advanceTimersByTimeAsync(2000);
  return result;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("lets only an administrator into the administration", async () => {
  signedIn({ user: { id: "me" } });
  role("ADMIN");
  expect(await sentTo(requireAdmin())).toBeUndefined();
  for (const other of ["USER", null]) {
    role(other);
    expect(await sentTo(requireAdmin())).toMatchObject({ to: "/" });
  }
});

it.each([
  ["a member page", requireAuth],
  ["the administration", requireAdmin],
])("asks a guest to sign in and returns to %s", async (_, guard) => {
  signedIn(null);
  expect(
    await sentTo(guard({ location: { href: "/me/settings?tab=data" } }))
  ).toMatchObject({ to: "/", search: { login: 1, next: "/me/settings?tab=data" } });
  const elsewhere = await sentTo(
    guard({ location: { href: "//evil.example.test" } })
  );
  expect(elsewhere.search).toEqual({ login: 1 });
});

it("lets a member in", async () => {
  signedIn({ user: { id: "me" } });
  expect(await sentTo(requireAuth())).toBeUndefined();
});
