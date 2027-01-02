import type { User } from "@supabase/supabase-js";
import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { getUserDisplayName, isEmailVerified, shownName } from "../user-utils";

const createMockUser = (overrides: Partial<User> = {}): User =>
  ({
    id: "user-123",
    email: "test@example.com",
    email_confirmed_at: "2024-01-01T00:00:00Z",
    app_metadata: {},
    user_metadata: { full_name: "John Doe" },
    aud: "authenticated",
    created_at: new Date().toISOString(),
    ...overrides,
  }) as User;

describe("isEmailVerified", () => {
  it("returns true when email is confirmed", () => {
    const user = createMockUser({
      email_confirmed_at: "2024-01-01T00:00:00Z",
    });
    expect(isEmailVerified(user)).toBe(true);
  });

  it("returns false when email is not confirmed", () => {
    const user = createMockUser({ email_confirmed_at: undefined });
    expect(isEmailVerified(user)).toBe(false);
  });

  it("returns false for null user", () => {
    expect(isEmailVerified(null)).toBe(false);
  });
});

describe("getUserDisplayName", () => {
  it("returns full_name from metadata", () => {
    const user = createMockUser({
      user_metadata: { full_name: "Jane Smith" },
    });
    expect(getUserDisplayName(user)).toBe("Jane Smith");
  });

  it("returns undefined when full_name not set", () => {
    const user = createMockUser({ user_metadata: {} });
    expect(getUserDisplayName(user)).toBeUndefined();
  });

  it("returns undefined for null user", () => {
    expect(getUserDisplayName(null)).toBeUndefined();
  });
});

describe("shownName", () => {
  const t = ((key: string) => key) as unknown as TFunction;

  it("takes the chosen name, then the other one, then says a member", () => {
    expect(shownName(t, { display_name: "Jana", name: "jana.n" })).toBe("Jana");
    expect(shownName(t, { display_name: "", name: "jana.n" })).toBe("jana.n");
    expect(shownName(t, { display_name: "", name: "" })).toBe("common.member");
    expect(shownName(t, null)).toBe("common.member");
  });

  it("does not say so while the name is loading", () => {
    expect(shownName(t, undefined, true)).toBe("…");
  });
});
