import { beforeEach, describe, expect, it, vi } from "vitest";

// Build mock Supabase chain — each method returns an object with all possible
// next-in-chain methods so any query order works
const mockSingle = vi.fn();
const mockOrder = vi.fn((): any => ({ data: [], error: null }));

// Use a function so we always get a fresh chain object with mockSingle
const chainObj = (): any => ({
  single: mockSingle,
  eq: (..._args: unknown[]) => chainObj(),
  order: mockOrder,
  ilike: (..._args: unknown[]) => ({ order: mockOrder, ...chainObj() }),
  select: (..._args: unknown[]) => ({ single: mockSingle, eq: (..._a: unknown[]) => chainObj() }),
});

const mockSelect = vi.fn((..._args: unknown[]): any => ({
  eq: (..._a: unknown[]) => chainObj(),
  single: mockSingle,
  order: mockOrder,
}));
const mockInsert = vi.fn(() => ({
  select: vi.fn(() => ({ single: mockSingle })),
}));
const mockUpdate = vi.fn(() => ({
  eq: vi.fn(() => ({ select: vi.fn(() => ({ single: mockSingle })) })),
}));
const mockDelete = vi.fn((): any => ({
  eq: vi.fn(() => ({ error: null })),
}));
const mockFrom = vi.fn(() => ({
  select: mockSelect,
  insert: mockInsert,
  update: mockUpdate,
  delete: mockDelete,
}));

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
  },
}));

// Also mock the relative import path used by the service
vi.mock("../../../settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
  },
}));

import {
  checkTravelLogOwnership,
  createTravelLog,
  deleteTravelLog,
  getMyTravelLogs,
  getPublicTravelLogs,
  getTravelLog,
  getTravelLogById,
  getTravelLogsByLocation,
  getTravelLogsByUser,
  getUserTravelLogCount,
  toggleTravelLogVisibility,
  updateTravelLog,
} from "../travel-logs-service";

beforeEach(() => {
  vi.clearAllMocks();
});

const mockLog = {
  id: "log-1",
  user_id: "user-1",
  title: "My Trip",
  content: "Great time!",
  location: "Prague",
  visibility: "PUBLIC",
  photos: [],
  created_at: "2024-01-01",
  updated_at: "2024-01-01",
};

describe("createTravelLog", () => {
  it("creates and returns travel log", async () => {
    mockSingle.mockResolvedValue({ data: mockLog, error: null });

    const result = await createTravelLog({
      user_id: "user-1",
      title: "My Trip",
      content: "Great time!",
    } as any);

    expect(mockFrom).toHaveBeenCalledWith("travel_logs");
    expect(result).toEqual(mockLog);
  });

  it("throws on error", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { message: "Insert failed" },
    });

    await expect(
      createTravelLog({ user_id: "u", title: "t", content: "c" } as any)
    ).rejects.toThrow("Failed to create travel log");
  });
});

describe("getTravelLogById", () => {
  it("returns log when found", async () => {
    mockSingle.mockResolvedValue({ data: mockLog, error: null });
    const result = await getTravelLogById("log-1");
    expect(result).toEqual(mockLog);
  });

  it("returns null for PGRST116", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });
    const result = await getTravelLogById("x");
    expect(result).toBeNull();
  });

  it("throws on other errors", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "ERR", message: "DB error" },
    });
    await expect(getTravelLogById("x")).rejects.toThrow(
      "Failed to fetch travel_logs: DB error"
    );
  });
});

describe("getTravelLog", () => {
  it("throws if log not found", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { message: "Not found" },
    });
    await expect(getTravelLog("x")).rejects.toThrow("Failed to fetch travel log");
  });

  it("returns log on success", async () => {
    mockSingle.mockResolvedValue({ data: mockLog, error: null });
    const result = await getTravelLog("log-1");
    expect(result).toEqual(mockLog);
  });
});

describe("getMyTravelLogs", () => {
  it("fetches user's travel logs", async () => {
    mockOrder.mockResolvedValue({ data: [mockLog], error: null });
    const result = await getMyTravelLogs("user-1");
    expect(result).toEqual([mockLog]);
  });

  it("throws on error", async () => {
    mockOrder.mockResolvedValue({
      data: null,
      error: { message: "Fetch failed" },
    });
    await expect(getMyTravelLogs("user-1")).rejects.toThrow(
      "Failed to fetch user travel logs"
    );
  });

  it("returns empty array when data is null", async () => {
    mockOrder.mockResolvedValue({ data: null, error: null });
    const result = await getMyTravelLogs("user-1");
    expect(result).toEqual([]);
  });
});

describe("updateTravelLog", () => {
  it("updates and returns log", async () => {
    const updated = { ...mockLog, title: "Updated Title" };
    mockSingle.mockResolvedValue({ data: updated, error: null });

    const result = await updateTravelLog("log-1", { title: "Updated Title" });
    expect(result).toEqual(updated);
  });

  it("throws on error", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { message: "Update failed" },
    });
    await expect(
      updateTravelLog("log-1", { title: "x" })
    ).rejects.toThrow("Failed to update travel log");
  });
});

describe("deleteTravelLog", () => {
  it("deletes successfully", async () => {
    mockDelete.mockReturnValue({
      eq: vi.fn(() => ({ error: null })),
    });
    await expect(deleteTravelLog("log-1")).resolves.toBeUndefined();
    expect(mockFrom).toHaveBeenCalledWith("travel_logs");
  });

  it("throws on error", async () => {
    mockDelete.mockReturnValue({
      eq: vi.fn(() => ({ error: { message: "Delete failed" } })),
    });
    await expect(deleteTravelLog("log-1")).rejects.toThrow(
      "Failed to delete travel log"
    );
  });
});

describe("checkTravelLogOwnership", () => {
  it("returns true when user owns the log", async () => {
    mockSingle.mockResolvedValue({
      data: { user_id: "user-1" },
      error: null,
    });
    const result = await checkTravelLogOwnership("log-1", "user-1");
    expect(result).toBe(true);
  });

  it("returns false when user does not own the log", async () => {
    mockSingle.mockResolvedValue({
      data: { user_id: "other-user" },
      error: null,
    });
    const result = await checkTravelLogOwnership("log-1", "user-1");
    expect(result).toBe(false);
  });

  it("returns false on error", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { message: "Error" },
    });
    const result = await checkTravelLogOwnership("log-1", "user-1");
    expect(result).toBe(false);
  });
});

// =====================================================
// getPublicTravelLogs
// =====================================================

describe("getPublicTravelLogs", () => {
  it("returns public logs", async () => {
    mockOrder.mockResolvedValueOnce({ data: [mockLog], error: null });

    const result = await getPublicTravelLogs();

    expect(mockFrom).toHaveBeenCalledWith("travel_logs");
    expect(result).toEqual([mockLog]);
  });

  it("throws on DB error", async () => {
    mockOrder.mockResolvedValueOnce({
      data: null,
      error: { message: "Fetch failed" },
    });

    await expect(getPublicTravelLogs()).rejects.toThrow(
      "Failed to fetch public travel logs: Fetch failed"
    );
  });
});

// =====================================================
// getTravelLogsByUser
// =====================================================

describe("getTravelLogsByUser", () => {
  it("returns public logs for a user by default", async () => {
    mockOrder.mockResolvedValueOnce({ data: [mockLog], error: null });

    const result = await getTravelLogsByUser("user-1");

    expect(result).toEqual([mockLog]);
  });

  it("returns all logs when includePrivate is true", async () => {
    mockOrder.mockResolvedValueOnce({ data: [mockLog], error: null });

    const result = await getTravelLogsByUser("user-1", true);

    expect(result).toEqual([mockLog]);
  });

  it("throws on DB error", async () => {
    mockOrder.mockResolvedValueOnce({
      data: null,
      error: { message: "Fetch failed" },
    });

    await expect(getTravelLogsByUser("user-1")).rejects.toThrow(
      "Failed to fetch user travel logs"
    );
  });
});

// =====================================================
// getTravelLogsByLocation
// =====================================================

describe("getTravelLogsByLocation", () => {
  it("returns logs matching the location", async () => {
    mockOrder.mockResolvedValueOnce({ data: [mockLog], error: null });

    const result = await getTravelLogsByLocation("Prague");

    expect(mockFrom).toHaveBeenCalledWith("travel_logs");
    expect(result).toEqual([mockLog]);
  });

  it("throws on DB error", async () => {
    mockOrder.mockResolvedValueOnce({
      data: null,
      error: { message: "Fetch failed" },
    });

    await expect(getTravelLogsByLocation("Prague")).rejects.toThrow(
      "Failed to fetch travel logs by location"
    );
  });
});

// =====================================================
// getUserTravelLogCount
// =====================================================

describe("getUserTravelLogCount", () => {
  it("returns the count for a user", async () => {
    mockSelect.mockReturnValueOnce({
      eq: vi.fn(() => ({ count: 7, error: null })),
    });

    const result = await getUserTravelLogCount("user-1");

    expect(result).toBe(7);
  });

  it("returns 0 when count is null", async () => {
    mockSelect.mockReturnValueOnce({
      eq: vi.fn(() => ({ count: null, error: null })),
    });

    const result = await getUserTravelLogCount("user-1");

    expect(result).toBe(0);
  });

  it("throws on DB error", async () => {
    mockSelect.mockReturnValueOnce({
      eq: vi.fn(() => ({ count: null, error: { message: "Count failed" } })),
    });

    await expect(getUserTravelLogCount("user-1")).rejects.toThrow(
      "Failed to count travel logs: Count failed"
    );
  });
});

// =====================================================
// toggleTravelLogVisibility
// =====================================================

describe("toggleTravelLogVisibility", () => {
  it("toggles from PUBLIC to PRIVATE", async () => {
    // getTravelLog call
    mockSingle.mockResolvedValueOnce({
      data: { ...mockLog, visibility: "PUBLIC" },
      error: null,
    });
    // updateTravelLog call
    const toggled = { ...mockLog, visibility: "PRIVATE" };
    mockSingle.mockResolvedValueOnce({ data: toggled, error: null });

    const result = await toggleTravelLogVisibility("log-1");

    expect(result.visibility).toBe("PRIVATE");
  });

  it("toggles from PRIVATE to PUBLIC", async () => {
    mockSingle.mockResolvedValueOnce({
      data: { ...mockLog, visibility: "PRIVATE" },
      error: null,
    });
    const toggled = { ...mockLog, visibility: "PUBLIC" };
    mockSingle.mockResolvedValueOnce({ data: toggled, error: null });

    const result = await toggleTravelLogVisibility("log-1");

    expect(result.visibility).toBe("PUBLIC");
  });
});
