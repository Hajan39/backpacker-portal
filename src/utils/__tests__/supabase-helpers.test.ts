import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock Supabase before importing helpers
const mockSingle = vi.fn();
const mockFrom = vi.fn(() => ({
  select: vi.fn((): any => ({
    eq: vi.fn(() => ({
      single: mockSingle,
    })),
  })),
}));

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
  },
}));

import {
  fetchOne,
  handleNetworkError,
  pickDefined,
} from "@/utils/supabase-helpers";

beforeEach(() => {
  vi.clearAllMocks();
});

// =====================================================
// fetchOne
// =====================================================

describe("fetchOne", () => {
  it("returns data on success", async () => {
    const mockData = { id: "1", name: "Test" };
    mockSingle.mockResolvedValueOnce({ data: mockData, error: null });

    const result = await fetchOne("users", "1");

    expect(mockFrom).toHaveBeenCalledWith("users");
    expect(result).toEqual(mockData);
  });

  it("returns null for PGRST116 (row not found)", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    const result = await fetchOne("users", "nonexistent");

    expect(result).toBeNull();
  });

  it("throws with table name in message for other errors", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "500", message: "DB error" },
    });

    await expect(fetchOne("users", "1")).rejects.toThrow(
      "Failed to fetch users: DB error"
    );
  });

  it("uses custom select column when provided", async () => {
    mockSingle.mockResolvedValueOnce({ data: { owner_id: "u1" }, error: null });

    const result = await fetchOne("travel_plans", "plan-1", "owner_id");

    expect(result).toEqual({ owner_id: "u1" });
  });
});

// =====================================================
// pickDefined
// =====================================================

describe("pickDefined", () => {
  it("removes undefined values", () => {
    const result = pickDefined({ a: 1, b: undefined, c: "hello" });

    expect(result).toEqual({ a: 1, c: "hello" });
    expect("b" in result).toBe(false);
  });

  it("keeps null values", () => {
    const result = pickDefined({ a: null, b: undefined });

    expect(result).toEqual({ a: null });
  });

  it("keeps falsy non-undefined values (0, false, empty string)", () => {
    const result = pickDefined({ a: 0, b: false, c: "" });

    expect(result).toEqual({ a: 0, b: false, c: "" });
  });

  it("returns empty object when all values are undefined", () => {
    const result = pickDefined({ a: undefined, b: undefined });

    expect(result).toEqual({});
  });

  it("returns a copy — original is unchanged", () => {
    const original = { a: 1, b: undefined };
    pickDefined(original);

    expect("b" in original).toBe(true);
  });
});

// =====================================================
// handleNetworkError
// =====================================================

describe("handleNetworkError", () => {
  it("throws a network error message for TypeError 'Failed to fetch'", () => {
    const error = new TypeError("Failed to fetch");

    expect(() => handleNetworkError("Load data", error)).toThrow(
      "Load data: Network error"
    );
  });

  it("rethrows other Error instances unchanged", () => {
    const error = new Error("Some DB error");

    expect(() => handleNetworkError("Load data", error)).toThrow(
      "Some DB error"
    );
  });

  it("rethrows the exact same error object for non-TypeError errors", () => {
    const error = new Error("Exact error");

    expect(() => handleNetworkError("Load data", error)).toThrow(error);
  });

  it("always throws — never returns", () => {
    expect(() =>
      handleNetworkError("op", new Error("anything"))
    ).toThrow();
  });
});
