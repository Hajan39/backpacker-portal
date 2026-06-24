import { beforeEach, describe, expect, it, vi } from "vitest";

// Build the mock Supabase chain before importing the service
const mockSingle = vi.fn();
const mockIs = vi.fn((): any => ({ single: mockSingle }));

const makeSelectChain = (): any => ({
  single: mockSingle,
  eq: (..._args: unknown[]): any => ({
    single: mockSingle,
    eq: (..._a: unknown[]): any => makeSelectChain(),
    is: mockIs,
    select: vi.fn(() => ({ single: mockSingle })),
    order: vi.fn(() => makeSelectChain()),
  }),
  is: mockIs,
  order: vi.fn(() => makeSelectChain()),
});

const mockSelect = vi.fn((): any => makeSelectChain());

const mockInsert = vi.fn(() => ({
  select: vi.fn(() => ({ single: mockSingle })),
}));

// update().eq() must support both:
//   deleteProfile: const { error } = await update().eq()
//   updateProfile: const { data, error } = await update().eq().select().single()
const mockUpdateEq = vi.fn((): any => ({
  error: null,
  select: vi.fn(() => ({ single: mockSingle })),
}));

const mockUpdate = vi.fn(() => ({
  eq: mockUpdateEq,
}));

const mockFrom = vi.fn(() => ({
  select: mockSelect,
  insert: mockInsert,
  update: mockUpdate,
}));

const mockRpc = vi.fn();

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
    rpc: (...args: unknown[]) => mockRpc(...(args as [])),
  },
}));

import { UserService } from "../user-service";

const mockProfile = {
  id: "user-1",
  name: "Alice",
  email: "alice@example.com",
  bio: null,
  profile_picture: null,
  is_visible_in_community: true,
  deleted_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
} as any;

beforeEach(() => {
  vi.clearAllMocks();
  // Restore default mockUpdateEq return (cleared by clearAllMocks)
  mockUpdateEq.mockImplementation((): any => ({
    error: null,
    select: vi.fn(() => ({ single: mockSingle })),
  }));
});

// =====================================================
// createProfile
// =====================================================

describe("UserService.createProfile", () => {
  it("creates and returns user profile", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockProfile, error: null });

    const result = await UserService.createProfile({ name: "Alice" } as any);

    expect(mockFrom).toHaveBeenCalledWith("users");
    expect(result).toEqual(mockProfile);
  });

  it("throws on DB error", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { message: "Insert failed" },
    });

    await expect(
      UserService.createProfile({ name: "Alice" } as any)
    ).rejects.toThrow("Failed to create user profile: Insert failed");
  });
});

// =====================================================
// getProfile
// =====================================================

describe("UserService.getProfile", () => {
  it("returns profile when found", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockProfile, error: null });

    const result = await UserService.getProfile("user-1");

    expect(mockFrom).toHaveBeenCalledWith("users");
    expect(result).toEqual(mockProfile);
  });

  it("returns null for PGRST116 (not found)", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    const result = await UserService.getProfile("nonexistent");

    expect(result).toBeNull();
  });

  it("throws on other DB errors", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "500", message: "Connection failed" },
    });

    await expect(UserService.getProfile("user-1")).rejects.toThrow(
      "Failed to fetch user profile: Connection failed"
    );
  });
});

// =====================================================
// updateProfile
// =====================================================

describe("UserService.updateProfile", () => {
  it("throws when profile does not exist", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    await expect(
      UserService.updateProfile("user-1", { name: "Bob" })
    ).rejects.toThrow("User profile not found");
  });

  it("updates and returns the profile", async () => {
    // first call: getProfile
    mockSingle.mockResolvedValueOnce({ data: mockProfile, error: null });
    // second call: update().eq().select().single()
    const updated = { ...mockProfile, name: "Bob" };
    mockSingle.mockResolvedValueOnce({ data: updated, error: null });

    const result = await UserService.updateProfile("user-1", { name: "Bob" });

    expect(result).toEqual(updated);
  });

  it("throws on update DB error", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockProfile, error: null });
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { message: "Update failed" },
    });

    await expect(
      UserService.updateProfile("user-1", { name: "Bob" })
    ).rejects.toThrow("Failed to update user profile: Update failed");
  });
});

// =====================================================
// deleteProfile
// =====================================================

describe("UserService.deleteProfile", () => {
  it("soft-deletes profile without error", async () => {
    // mockUpdateEq default returns { error: null, select: fn }
    await expect(UserService.deleteProfile("user-1")).resolves.toBeUndefined();

    expect(mockFrom).toHaveBeenCalledWith("users");
    expect(mockUpdate).toHaveBeenCalled();
  });

  it("throws on DB error", async () => {
    mockUpdateEq.mockReturnValueOnce({
      error: { message: "Delete failed" },
    });

    await expect(UserService.deleteProfile("user-1")).rejects.toThrow(
      "Failed to delete user profile: Delete failed"
    );
  });
});

// =====================================================
// searchProfiles
// =====================================================

describe("UserService.searchProfiles", () => {
  it("calls search_users RPC and returns profiles", async () => {
    mockRpc.mockResolvedValueOnce({ data: [mockProfile], error: null });

    const result = await UserService.searchProfiles("Alice");

    expect(mockRpc).toHaveBeenCalledWith("search_users", {
      search_term: "Alice",
      result_limit: 10,
    });
    expect(result).toEqual([mockProfile]);
  });

  it("respects custom limit", async () => {
    mockRpc.mockResolvedValueOnce({ data: [], error: null });

    await UserService.searchProfiles("Alice", 5);

    expect(mockRpc).toHaveBeenCalledWith("search_users", {
      search_term: "Alice",
      result_limit: 5,
    });
  });

  it("returns empty array when RPC returns null", async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: null });

    const result = await UserService.searchProfiles("nobody");

    expect(result).toEqual([]);
  });

  it("throws on RPC error", async () => {
    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { message: "RPC failed" },
    });

    await expect(UserService.searchProfiles("Alice")).rejects.toThrow(
      "Failed to search profiles: RPC failed"
    );
  });
});

// =====================================================
// getPublicProfileByUserId
// =====================================================

describe("UserService.getPublicProfileByUserId", () => {
  it("returns profile when found", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockProfile, error: null });

    const result = await UserService.getPublicProfileByUserId("user-1");

    expect(mockFrom).toHaveBeenCalledWith("users");
    expect(result).toEqual(mockProfile);
  });

  it("returns null when not found (PGRST116)", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    const result = await UserService.getPublicProfileByUserId("nonexistent");

    expect(result).toBeNull();
  });
});
