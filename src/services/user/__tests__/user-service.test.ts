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
const mockGetSession = vi.fn();

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
    rpc: (...args: unknown[]) => mockRpc(...(args as [])),
    auth: { getSession: () => mockGetSession() },
  },
}));

/** Signs in `userId` for the profile functions (null = guest). */
const signInAs = (userId: string | null) =>
  mockGetSession.mockResolvedValue({
    data: { session: userId ? { user: { id: userId } } : null },
  });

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
  mockInsert.mockImplementation((): any => ({ error: null }));
  signInAs("user-1");
});

// =====================================================
// createProfile
// =====================================================

describe("UserService.createProfile", () => {
  it("inserts the profile and reads it back through get_my_profile", async () => {
    mockRpc.mockResolvedValueOnce({ data: [mockProfile], error: null });

    const result = await UserService.createProfile({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
    } as any);

    expect(mockFrom).toHaveBeenCalledWith("users");
    expect(mockInsert).toHaveBeenCalled();
    expect(mockRpc).toHaveBeenCalledWith("get_my_profile");
    expect(result).toEqual(mockProfile);
  });

  it("fills in the signed-in user's id, which the database requires", async () => {
    mockRpc.mockResolvedValueOnce({ data: [mockProfile], error: null });

    await UserService.createProfile({ name: "Alice", email: "a@b.cz" } as any);

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ id: "user-1" })
    );
  });

  it("throws on DB error", async () => {
    mockInsert.mockImplementationOnce((): any => ({
      error: { message: "Insert failed" },
    }));

    await expect(
      UserService.createProfile({ id: "user-1" } as any)
    ).rejects.toThrow("Failed to create user profile: Insert failed");
  });
});

// =====================================================
// getProfile
// =====================================================

describe("UserService.getProfile", () => {
  it("reads the signed-in user's own full profile", async () => {
    mockRpc.mockResolvedValueOnce({ data: [mockProfile], error: null });

    const result = await UserService.getProfile("user-1");

    expect(mockRpc).toHaveBeenCalledWith("get_my_profile");
    expect(result).toEqual(mockProfile);
  });

  it("reads another member through the contact-free function", async () => {
    const other = { ...mockProfile, id: "user-2", email: "" };
    mockRpc.mockResolvedValueOnce({ data: [other], error: null });

    const result = await UserService.getProfile("user-2");

    expect(mockRpc).toHaveBeenCalledWith("get_user_profile", {
      p_user_id: "user-2",
    });
    expect(result?.email).toBe("");
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("returns null when there is no such profile", async () => {
    mockRpc.mockResolvedValueOnce({ data: [], error: null });

    expect(await UserService.getProfile("user-1")).toBeNull();
  });

  it("returns null for a deleted profile", async () => {
    mockRpc.mockResolvedValueOnce({
      data: [{ ...mockProfile, deleted_at: "2026-01-01T00:00:00Z" }],
      error: null,
    });

    expect(await UserService.getProfile("user-1")).toBeNull();
  });

  it("throws on DB errors", async () => {
    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { code: "42501", message: "permission denied" },
    });

    await expect(UserService.getProfile("user-1")).rejects.toThrow(
      "Failed to fetch user profile: permission denied"
    );
  });
});

// =====================================================
// updateProfile
// =====================================================

describe("UserService.updateProfile", () => {
  it("throws when profile does not exist", async () => {
    mockRpc.mockResolvedValueOnce({ data: [], error: null });

    await expect(
      UserService.updateProfile("user-1", { bio: "x" } as any)
    ).rejects.toThrow("User profile not found");
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("updates without asking for the row back, then reloads it", async () => {
    const updated = { ...mockProfile, bio: "Updated" };
    mockRpc
      .mockResolvedValueOnce({ data: [mockProfile], error: null })
      .mockResolvedValueOnce({ data: [updated], error: null });

    const result = await UserService.updateProfile("user-1", {
      bio: "Updated",
    } as any);

    expect(mockUpdate).toHaveBeenCalledWith({ bio: "Updated" });
    expect(result).toEqual(updated);
  });

  it("throws on update DB error", async () => {
    mockRpc.mockResolvedValueOnce({ data: [mockProfile], error: null });
    mockUpdateEq.mockReturnValueOnce({ error: { message: "Update failed" } });

    await expect(
      UserService.updateProfile("user-1", { bio: "x" } as any)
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
  it("returns the contact-free profile for a guest", async () => {
    signInAs(null);
    const publicProfile = { ...mockProfile, email: "" };
    mockRpc.mockResolvedValueOnce({ data: [publicProfile], error: null });

    const result = await UserService.getPublicProfileByUserId("user-1");

    expect(mockRpc).toHaveBeenCalledWith("get_user_profile", {
      p_user_id: "user-1",
    });
    expect(result).toEqual(publicProfile);
  });

  it("returns null when not found", async () => {
    signInAs(null);
    mockRpc.mockResolvedValueOnce({ data: [], error: null });

    expect(await UserService.getPublicProfileByUserId("nonexistent")).toBeNull();
  });
});
