import { beforeEach, describe, expect, it, vi } from "vitest";

// Build the mock Supabase chain before importing
const mockSingle = vi.fn();
const mockRange = vi.fn((): any => ({ data: [], error: null }));
const mockOrder = vi.fn((): any => ({
  order: () => ({ range: mockRange }),
  range: mockRange,
  data: [],
  error: null,
}));

function makeChain(): any {
  return {
    eq: vi.fn(() => makeChain()),
    is: vi.fn(() => makeChain()),
    not: vi.fn(() => makeChain()),
    or: vi.fn(() => makeChain()),
    order: mockOrder,
    range: mockRange,
    select: vi.fn(() => makeChain()),
    single: mockSingle,
  };
}

const mockInsert = vi.fn(() => makeChain());
const mockUpdate = vi.fn(() => makeChain());
const mockDelete = vi.fn(() => makeChain());
const mockFrom = vi.fn(() => ({
  select: vi.fn(() => makeChain()),
  insert: mockInsert,
  update: mockUpdate,
  delete: mockDelete,
}));

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
  },
}));

import { PlanConflictError, TravelService } from "../travel-service";

const mockUser = {
  id: "user-1",
  email: "user@example.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
} as any;

const mockPlan = {
  id: "plan-1",
  owner_id: "user-1",
  title: "Europe Trip",
  start_date: "2024-06-01",
  end_date: "2024-06-30",
  destinations: ["Paris", "Rome"],
  notes: null,
  participant_ids: [],
  itinerary: [],
  visibility: "PRIVATE",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

beforeEach(() => {
  vi.clearAllMocks();
});

// =====================================================
// getMyPlans
// =====================================================

describe("TravelService.getMyPlans", () => {
  it("throws when user is not authenticated", async () => {
    await expect(TravelService.getMyPlans(null)).rejects.toThrow();
  });

  it("returns plans for authenticated user", async () => {
    mockOrder.mockResolvedValueOnce({ data: [mockPlan], error: null });

    const result = await TravelService.getMyPlans(mockUser);

    expect(mockFrom).toHaveBeenCalledWith("travel_plans");
    expect(result).toEqual([mockPlan]);
  });

  it("throws on DB error", async () => {
    mockOrder.mockResolvedValueOnce({
      data: null,
      error: { message: "Fetch failed" },
    });

    await expect(TravelService.getMyPlans(mockUser)).rejects.toThrow(
      "Failed to fetch travel plans: Fetch failed"
    );
  });
});

// =====================================================
// getPublicPlans
// =====================================================

describe("TravelService.getPublicPlans", () => {
  it("returns public plans with defaults", async () => {
    mockRange.mockResolvedValueOnce({ data: [mockPlan], error: null });

    const result = await TravelService.getPublicPlans();

    expect(mockFrom).toHaveBeenCalledWith("travel_plans");
    expect(result).toEqual([mockPlan]);
  });

  it("throws on DB error", async () => {
    mockRange.mockResolvedValueOnce({
      data: null,
      error: { message: "Fetch failed" },
    });

    await expect(TravelService.getPublicPlans()).rejects.toThrow(
      "Failed to fetch public travel plans: Fetch failed"
    );
  });
});

// =====================================================
// getSharedWithMe
// =====================================================

describe("TravelService.getSharedWithMe", () => {
  it("throws when user is not authenticated", async () => {
    await expect(TravelService.getSharedWithMe(null)).rejects.toThrow();
  });

  it("returns plans shared with the user", async () => {
    mockOrder.mockResolvedValueOnce({
      data: [mockPlan],
      error: null,
    });

    const result = await TravelService.getSharedWithMe(mockUser);

    expect(result).toHaveLength(1);
  });

  it("throws on DB error", async () => {
    mockOrder.mockResolvedValueOnce({
      data: null,
      error: { message: "Fetch failed" },
    });

    await expect(TravelService.getSharedWithMe(mockUser)).rejects.toThrow(
      "Failed to fetch shared travel plans: Fetch failed"
    );
  });
});

// =====================================================
// getById
// =====================================================

describe("TravelService.getById", () => {
  it("returns plan when found", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockPlan, error: null });

    const result = await TravelService.getById("plan-1");

    expect(result).toEqual(mockPlan);
  });

  it("returns null when not found (PGRST116)", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    const result = await TravelService.getById("nonexistent");

    expect(result).toBeNull();
  });
});

// =====================================================
// createPlan
// =====================================================

describe("TravelService.createPlan", () => {
  it("throws when user is not authenticated", async () => {
    await expect(
      TravelService.createPlan({ title: "Trip" } as any, null)
    ).rejects.toThrow();
  });

  it("creates and returns the plan", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockPlan, error: null });

    const result = await TravelService.createPlan(
      { title: "Europe Trip" } as any,
      mockUser
    );

    expect(mockFrom).toHaveBeenCalledWith("travel_plans");
    expect(result).toEqual(mockPlan);
  });

  it("throws on DB error", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { message: "Insert failed" },
    });

    await expect(
      TravelService.createPlan({ title: "Trip" } as any, mockUser)
    ).rejects.toThrow("Failed to create travel plan: Insert failed");
  });

  it("sets owner_id from authenticated user", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockPlan, error: null });

    await TravelService.createPlan({ title: "Trip" } as any, mockUser);

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ owner_id: "user-1" })
    );
  });
});

// =====================================================
// updatePlan
// =====================================================

describe("TravelService.updatePlan", () => {
  it("throws when user is not authenticated", async () => {
    await expect(
      TravelService.updatePlan("plan-1", { title: "New" }, null)
    ).rejects.toThrow();
  });

  it("throws when plan is not found", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    await expect(
      TravelService.updatePlan("nonexistent", { title: "New" }, mockUser)
    ).rejects.toThrow("Travel plan not found");
  });

  it("throws when user does not own the plan", async () => {
    // fetchOne returns plan owned by someone else
    mockSingle.mockResolvedValueOnce({
      data: { owner_id: "other-user-999" },
      error: null,
    });

    await expect(
      TravelService.updatePlan("plan-1", { title: "New" }, mockUser)
    ).rejects.toThrow();
  });

  it("updates and returns the plan", async () => {
    // fetchOne — ownership check
    mockSingle.mockResolvedValueOnce({
      data: { owner_id: "user-1" },
      error: null,
    });
    // update().eq().select().single()
    const updated = { ...mockPlan, title: "Updated Trip" };
    mockSingle.mockResolvedValueOnce({ data: updated, error: null });

    const result = await TravelService.updatePlan(
      "plan-1",
      { title: "Updated Trip" },
      mockUser
    );

    expect(result).toEqual(updated);
  });

  it("does not write over a version nobody has seen", async () => {
    mockSingle.mockResolvedValueOnce({
      data: { owner_id: "user-1" },
      error: null,
    });
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "No rows" },
    });

    await expect(
      TravelService.updatePlan("plan-1", { title: "New" }, mockUser, "earlier")
    ).rejects.toBeInstanceOf(PlanConflictError);
  });
});

// =====================================================
// deletePlan
// =====================================================

describe("TravelService.deletePlan", () => {
  it("throws when user is not authenticated", async () => {
    await expect(
      TravelService.deletePlan("plan-1", null)
    ).rejects.toThrow();
  });

  it("returns silently when plan does not exist", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    await expect(
      TravelService.deletePlan("nonexistent", mockUser)
    ).resolves.toBeUndefined();
  });

  it("throws when user does not own the plan", async () => {
    mockSingle.mockResolvedValueOnce({
      data: { owner_id: "other-user-999" },
      error: null,
    });

    await expect(
      TravelService.deletePlan("plan-1", mockUser)
    ).rejects.toThrow();
  });

  it("deletes the plan successfully", async () => {
    // fetchOne — ownership check
    mockSingle.mockResolvedValueOnce({
      data: { owner_id: "user-1" },
      error: null,
    });
    // delete().eq() — success (makeChain has no error property)

    await expect(
      TravelService.deletePlan("plan-1", mockUser)
    ).resolves.toBeUndefined();

    expect(mockFrom).toHaveBeenCalledWith("travel_plans");
  });

  it("throws on DB delete error", async () => {
    mockSingle.mockResolvedValueOnce({
      data: { owner_id: "user-1" },
      error: null,
    });
    mockDelete.mockReturnValueOnce({
      eq: vi.fn(() => ({ error: { message: "Delete failed" } })),
    });

    await expect(
      TravelService.deletePlan("plan-1", mockUser)
    ).rejects.toThrow("Failed to delete travel plan: Delete failed");
  });
});
