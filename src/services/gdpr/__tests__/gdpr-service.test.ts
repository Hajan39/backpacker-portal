import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock supabase before importing the service
const mockUpsert = vi.fn();
const mockSingle = vi.fn();
const mockEq = vi.fn(() => ({ single: mockSingle }));
const mockSelect = vi.fn(() => ({ eq: mockEq }));
const mockFrom = vi.fn(() => ({
  upsert: mockUpsert,
  select: mockSelect,
}));

const mockGetSession = vi.fn();

vi.mock("@/settings/supabase", () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...(args as []))  ,
    },
    from: (...args: unknown[]) => mockFrom(...(args as [])),
  },
}));

import type { CookieConsents } from "../gdpr-service";
import { gdprService } from "../gdpr-service";

// Helpers
const LOCALSTORAGE_KEY = "cookie_consents";

const allAccepted: CookieConsents = {
  essential: true,
  analytics: true,
};

const essentialOnly: CookieConsents = {
  essential: true,
  analytics: false,
};

function mockGuest(): void {
  mockGetSession.mockResolvedValue({ data: { session: null } });
}

function mockAuthUser(userId = "user-123"): void {
  mockGetSession.mockResolvedValue({
    data: { session: { user: { id: userId } } },
  });
}

function setLocalConsent(consents: CookieConsents, date = new Date()): void {
  localStorage.setItem(
    LOCALSTORAGE_KEY,
    JSON.stringify({ consents, timestamp: date.toISOString() })
  );
}

function getStoredLocal(): { consents: CookieConsents } | null {
  const raw = localStorage.getItem(LOCALSTORAGE_KEY);
  if (!raw) return null;
  return JSON.parse(raw);
}

const mockDbSettings = (consents: CookieConsents) => ({
  user_id: "user-123",
  allow_cookies: consents.essential,
  allow_data_processing: false,
  allow_analytics: consents.analytics,
  allow_marketing: false,
  allow_third_party: false,
  allow_communications: false,
  created_at: null,
  updated_at: null,
  last_updated: new Date(Date.now() - 86_400_000).toISOString(),
});

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mockUpsert.mockResolvedValue({ error: null });
});

afterEach(() => {
  localStorage.clear();
});

// ─── saveConsent ───────────────────────────────────────────────

describe("gdprService.saveConsent", () => {
  it("saves to localStorage for guest users", async () => {
    mockGuest();

    await gdprService.saveConsent(allAccepted);

    const stored = getStoredLocal();
    expect(stored).not.toBeNull();
    expect(stored!.consents).toEqual(allAccepted);
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("saves to database AND localStorage for authenticated users", async () => {
    mockAuthUser("user-456");
    mockUpsert.mockResolvedValue({ error: null });

    await gdprService.saveConsent(essentialOnly);

    // DB upsert called
    expect(mockFrom).toHaveBeenCalledWith("privacy_settings");
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "user-456",
        allow_analytics: false,
        allow_marketing: false,
        allow_data_processing: false,
        allow_cookies: true,
        allow_third_party: false,
      }),
      { onConflict: "user_id" }
    );

    // localStorage also written (cache for banner)
    const stored = getStoredLocal();
    expect(stored!.consents).toEqual(essentialOnly);
  });

  it("falls back to localStorage if DB save fails", async () => {
    mockAuthUser();
    mockUpsert.mockResolvedValue({
      error: { message: "DB error", code: "500" },
    });

    await gdprService.saveConsent(allAccepted);

    // Should not throw, should fall back to localStorage
    const stored = getStoredLocal();
    expect(stored!.consents).toEqual(allAccepted);
  });
});

// ─── getConsent ────────────────────────────────────────────────

describe("gdprService.getConsent", () => {
  it("returns null when no consent exists (guest, empty localStorage)", async () => {
    mockGuest();

    const result = await gdprService.getConsent();

    expect(result).toBeNull();
  });

  it("returns localStorage consent for guest users", async () => {
    mockGuest();
    setLocalConsent(essentialOnly);

    const result = await gdprService.getConsent();

    expect(result).toEqual(essentialOnly);
  });

  it.each([
    ["asks in a new browser although the account agreed elsewhere", null],
    ["a newer yes here holds", allAccepted],
  ])("%s", async (_, here) => {
    mockAuthUser();
    if (here) {
      setLocalConsent(here);
    }
    mockSingle.mockResolvedValue({
      data: mockDbSettings(here ? essentialOnly : allAccepted),
      error: null,
    });
    expect(await gdprService.getConsent()).toEqual(here);
  });

  it("does not ask who refused in another browser, also after an older yes here", async () => {
    mockAuthUser();
    mockSingle.mockResolvedValue({
      data: mockDbSettings(essentialOnly),
      error: null,
    });
    expect(await gdprService.getConsent()).toEqual(essentialOnly);
    setLocalConsent(allAccepted, new Date(Date.now() - 2 * 86_400_000));
    expect(await gdprService.getConsent()).toEqual(essentialOnly);
  });

  it("a guest who refused stays refused after signing in to an account that agreed", async () => {
    mockGuest();
    await gdprService.saveConsent(essentialOnly);
    mockAuthUser();
    mockSingle.mockResolvedValue({
      data: mockDbSettings(allAccepted),
      error: null,
    });
    expect(await gdprService.getConsent()).toEqual(essentialOnly);
    expect(await gdprService.getConsent()).toEqual(essentialOnly);
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it("falls back to localStorage if DB has no record for authenticated user", async () => {
    mockAuthUser("user-123");
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "No rows found" },
    });
    setLocalConsent(essentialOnly);

    const result = await gdprService.getConsent();

    expect(result).toEqual(essentialOnly);
  });

  it("falls back to localStorage on DB error", async () => {
    mockAuthUser();
    mockSingle.mockRejectedValue(new Error("Network error"));
    setLocalConsent(allAccepted);

    const result = await gdprService.getConsent();

    expect(result).toEqual(allAccepted);
  });
});

// ─── hasConsent ────────────────────────────────────────────────

describe("gdprService.hasConsent", () => {
  it("returns false when no consent exists", async () => {
    mockGuest();

    expect(await gdprService.hasConsent("analytics")).toBe(false);
  });

  it("returns correct value for specific consent type", async () => {
    mockGuest();
    setLocalConsent(essentialOnly);

    expect(await gdprService.hasConsent("essential")).toBe(true);
    expect(await gdprService.hasConsent("analytics")).toBe(false);
  });

  it("returns true for all types when all accepted", async () => {
    mockGuest();
    setLocalConsent(allAccepted);

    expect(await gdprService.hasConsent("essential")).toBe(true);
    expect(await gdprService.hasConsent("analytics")).toBe(true);
  });
});

describe("gdprService.forgetPermission", () => {
  it.each([
    ["forgets a yes, so that the next person is asked", allAccepted, null],
    ["keeps a no", essentialOnly, essentialOnly],
  ])("%s", async (_, answer, left) => {
    mockGuest();
    setLocalConsent(answer);
    gdprService.forgetPermission();
    expect(await gdprService.getConsent()).toEqual(left);
  });
});

// ─── savePrivacySettings ───────────────────────────────────────

describe("gdprService.savePrivacySettings", () => {
  it("upserts settings with last_updated timestamp", async () => {
    mockUpsert.mockResolvedValue({ error: null });

    await gdprService.savePrivacySettings({
      user_id: "user-123",
      allow_analytics: true,
      allow_marketing: false,
      allow_third_party: false,
      allow_data_processing: false,
      allow_communications: false,
      allow_cookies: true,
    });

    expect(mockFrom).toHaveBeenCalledWith("privacy_settings");
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "user-123",
        allow_analytics: true,
        last_updated: expect.any(String),
      }),
      { onConflict: "user_id" }
    );
  });

  it("throws on DB error", async () => {
    mockUpsert.mockResolvedValue({
      error: { message: "Permission denied" },
    });

    await expect(
      gdprService.savePrivacySettings({
        user_id: "user-123",
        allow_analytics: false,
        allow_marketing: false,
        allow_third_party: false,
        allow_data_processing: false,
        allow_communications: false,
        allow_cookies: true,
      })
    ).rejects.toThrow("Failed to save privacy settings: Permission denied");
  });
});

// ─── getPrivacySettings ────────────────────────────────────────

describe("gdprService.getPrivacySettings", () => {
  it("returns settings when found", async () => {
    const dbData = mockDbSettings(allAccepted);
    mockSingle.mockResolvedValue({ data: dbData, error: null });

    const result = await gdprService.getPrivacySettings("user-123");

    expect(result).toEqual(dbData);
    expect(mockFrom).toHaveBeenCalledWith("privacy_settings");
  });

  it("returns null when no record exists (PGRST116)", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "No rows found" },
    });

    const result = await gdprService.getPrivacySettings("user-123");

    expect(result).toBeNull();
  });

  it("throws on unexpected DB error", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "Permission denied" },
    });

    await expect(
      gdprService.getPrivacySettings("user-123")
    ).rejects.toThrow("Failed to get privacy settings: Permission denied");
  });
});

describe("how long an answer lasts", () => {
  const monthsAgo = (months: number) =>
    new Date(Date.now() - months * 30.5 * 86_400_000);

  it("asks a guest again after a year", async () => {
    mockGuest();
    setLocalConsent(allAccepted, monthsAgo(11));
    expect(await gdprService.getConsent()).toEqual(allAccepted);
    setLocalConsent(allAccepted, monthsAgo(13));
    expect(await gdprService.getConsent()).toBeNull();
  });

  it("asks a member again after a year", async () => {
    mockAuthUser();
    mockSingle.mockResolvedValue({
      data: {
        ...mockDbSettings(essentialOnly),
        last_updated: monthsAgo(13).toISOString(),
      },
      error: null,
    });
    expect(await gdprService.getConsent()).toBeNull();
  });

  it("keeps a refusal that the database did not get", async () => {
    mockAuthUser();
    mockSingle.mockResolvedValue({
      data: {
        ...mockDbSettings(allAccepted),
        last_updated: monthsAgo(1).toISOString(),
      },
      error: null,
    });
    mockUpsert.mockResolvedValue({ error: { message: "offline" } });
    await gdprService.saveConsent(essentialOnly);
    expect(await gdprService.getConsent()).toEqual(essentialOnly);
  });
});

describe("an answer given while the account is still being asked", () => {
  it.each([
    ["a yes", allAccepted],
    ["a no", essentialOnly],
  ])("%s counts", async (_, answer) => {
    let arrive: (value: unknown) => void = () => undefined;
    mockGetSession.mockReturnValueOnce(
      new Promise((resolve) => {
        arrive = resolve;
      })
    );
    const asked = gdprService.getConsent();
    setLocalConsent(answer);
    arrive({ data: { session: null } });
    expect(await asked).toEqual(answer);
  });
});
