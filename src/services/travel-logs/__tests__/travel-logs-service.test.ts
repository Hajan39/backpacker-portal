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

const forgetPhotos = vi.hoisted(() => vi.fn());
vi.mock("@/services/photos-service", () => ({ forgetPhotos }));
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
  createTravelLog,
  deleteTravelLog,
  getMyTravelLogs,
  getPublicTravelLogs,
  getTravelLog,
  getTravelLogById,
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
      eq: vi.fn(() => ({
        select: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({ data: { photos: ["https://x.supabase.co/a.jpg"] }, error: null }),
        })),
      })),
    });
    await expect(deleteTravelLog("log-1")).resolves.toBeUndefined();
    expect(mockFrom).toHaveBeenCalledWith("travel_logs");
    expect(forgetPhotos).toHaveBeenCalledWith(["https://x.supabase.co/a.jpg"]);
  });

  it("throws on error", async () => {
    mockDelete.mockReturnValue({
      eq: vi.fn(() => ({
        select: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: "Delete failed" } }),
        })),
      })),
    });
    await expect(deleteTravelLog("log-1")).rejects.toThrow(
      "Failed to delete travel log"
    );
    expect(forgetPhotos).not.toHaveBeenCalled();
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
