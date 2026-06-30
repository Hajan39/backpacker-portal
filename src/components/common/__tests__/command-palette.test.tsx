import { describe, expect, it, vi } from "vitest";

// command-palette transitively imports the supabase client (via search-service),
// which throws without env — mock it so the pure helper can be imported.
vi.mock("@/settings/supabase", () => ({ supabase: {} }));

import { getCommandGroups } from "../command-palette";

const t = (_key: string, fallback: string) => fallback;

describe("getCommandGroups", () => {
  it("always includes navigate and help groups", () => {
    const ids = getCommandGroups(false, t).map((g) => g.id);
    expect(ids).toContain("navigate");
    expect(ids).toContain("help");
  });

  it("shows guest auth items when signed out", () => {
    const groups = getCommandGroups(false, t);
    const ids = groups.map((g) => g.id);
    expect(ids).toContain("guest");
    expect(ids).not.toContain("account");

    const guestItemIds = groups
      .find((g) => g.id === "guest")
      ?.items.map((i) => i.id);
    expect(guestItemIds).toEqual(["login", "register"]);
  });

  it("shows account items (incl. logout) when signed in", () => {
    const groups = getCommandGroups(true, t);
    const ids = groups.map((g) => g.id);
    expect(ids).toContain("account");
    expect(ids).not.toContain("guest");

    const account = groups.find((g) => g.id === "account");
    const logout = account?.items.find((i) => i.id === "logout");
    expect(logout?.action).toBe("logout");
    expect(logout?.to).toBeUndefined();
    expect(account?.items.some((i) => i.id === "post-job")).toBe(true);
  });

  it("gives every navigable item an absolute path", () => {
    for (const group of getCommandGroups(true, t)) {
      for (const item of group.items) {
        if (item.action) {
          continue;
        }
        expect(item.to, `${item.id} should have a path`).toMatch(/^\//);
      }
    }
  });

  it("has unique item ids across all groups", () => {
    const allIds = getCommandGroups(true, t).flatMap((g) =>
      g.items.map((i) => i.id)
    );
    expect(new Set(allIds).size).toBe(allIds.length);
  });
});
