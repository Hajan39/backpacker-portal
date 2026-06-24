import { beforeEach, describe, expect, it, vi } from "vitest";

// Build the mock Supabase chain before importing the service.
// The listings service has a deep call chain; keep the shared mocks
// flexible enough to handle all paths.
const mockSingle = vi.fn();
const mockMaybeSingle = vi.fn();

// Forward declarations so callbacks can reference each other
let mockFrom: ReturnType<typeof vi.fn>;

// A chainable builder that always returns itself (or terminal results)
// so any sequence of .eq().eq().order().limit().single() etc. works.
function makeChain(overrides: Record<string, unknown> = {}): any {
  const chain: any = {
    eq: vi.fn(() => makeChain()),
    neq: vi.fn(() => makeChain()),
    in: vi.fn(() => makeChain()),
    not: vi.fn(() => makeChain()),
    or: vi.fn(() => makeChain()),
    ilike: vi.fn(() => makeChain()),
    order: vi.fn(() => makeChain()),
    limit: vi.fn(() => makeChain()),
    range: vi.fn(() => makeChain()),
    select: vi.fn(() => makeChain()),
    maybeSingle: mockMaybeSingle,
    single: mockSingle,
    // default resolved value for awaited chains
    then: undefined,
    ...overrides,
  };
  return chain;
}

const mockSelect = vi.fn(() => makeChain());
const mockInsert = vi.fn(() => ({
  select: vi.fn(() => ({
    single: mockSingle,
  })),
  error: null,
}));
const mockUpdate = vi.fn(() => ({
  eq: vi.fn(() => ({
    data: null,
    error: null,
    eq: vi.fn(() => ({ data: null, error: null })),
    select: vi.fn(() => ({ single: mockSingle })),
  })),
}));
const mockDelete = vi.fn(() => ({
  eq: vi.fn(() => ({ data: null, error: null })),
}));
const mockUpsert = vi.fn(() => ({ data: null, error: null }));
const mockRpc = vi.fn();

mockFrom = vi.fn(() => ({
  select: mockSelect,
  insert: mockInsert,
  update: mockUpdate,
  delete: mockDelete,
  upsert: mockUpsert,
}));

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
    rpc: (...args: unknown[]) => mockRpc(...(args as [])),
  },
}));

import {
  createListing,
  deleteListing,
  getActiveListings,
  getListingById,
  getListingStats,
  getMyListings,
  getMyOffers,
  publishListing,
} from "../listings-service";

const mockListing = {
  id: "listing-1",
  owner_id: "user-123",
  title: "Toyota HiAce Campervan",
  description: "Ready for the road, all set up.",
  category: "gear",
  condition: "good",
  photos: ["photo1.jpg"],
  status: "owned",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

beforeEach(() => {
  vi.clearAllMocks();
  // Re-wire the shared mocks after clearAllMocks so they return fresh chains
  mockFrom.mockImplementation(() => ({
    select: mockSelect,
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
    upsert: mockUpsert,
  }));
  mockSelect.mockImplementation(() => makeChain());
  mockInsert.mockImplementation(() => ({
    select: vi.fn(() => ({ single: mockSingle })),
    error: null,
  }));
  mockUpdate.mockImplementation(() => ({
    eq: vi.fn(() => ({
      data: null,
      error: null,
      eq: vi.fn(() => ({ data: null, error: null })),
      select: vi.fn(() => ({ single: mockSingle })),
    })),
  }));
  mockDelete.mockImplementation(() => ({
    eq: vi.fn(() => ({ data: null, error: null })),
  }));
  mockUpsert.mockImplementation(() => ({ data: null, error: null }));
});

// =====================================================
// getListingById
// =====================================================

describe("getListingById", () => {
  it("returns listing when found", async () => {
    mockSingle.mockResolvedValueOnce({ data: mockListing, error: null });

    const result = await getListingById("listing-1");

    expect(mockFrom).toHaveBeenCalledWith("listings");
    expect(result).toEqual(mockListing);
  });

  it("returns null when listing is not found (PGRST116)", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    const result = await getListingById("nonexistent-id");

    expect(result).toBeNull();
  });

  it("throws on other errors", async () => {
    mockSingle.mockResolvedValueOnce({
      data: null,
      error: { code: "PGRST500", message: "Internal server error" },
    });

    await expect(getListingById("listing-1")).rejects.toThrow(
      "Failed to fetch listings: Internal server error"
    );
  });
});

// =====================================================
// getActiveListings
// =====================================================

describe("getActiveListings", () => {
  it("fetches for_sale listings without options", async () => {
    // select(*).eq("status","for_sale").order(...) -> resolves with data
    const orderChain = { data: [], error: null };
    const eqChain: any = {
      order: vi.fn(() => orderChain),
      eq: vi.fn(() => eqChain),
      or: vi.fn(() => eqChain),
      range: vi.fn().mockResolvedValue({ data: [], error: null }),
    };
    mockSelect.mockReturnValueOnce({ eq: vi.fn(() => eqChain) });

    const result = await getActiveListings();

    expect(mockFrom).toHaveBeenCalledWith("listings");
    expect(result).toEqual([]);
  });

  it("applies category filter and returns results", async () => {
    const innerChain: any = {
      eq: vi.fn(() => innerChain),
      or: vi.fn(() => innerChain),
      order: vi.fn(() => innerChain),
      range: vi.fn().mockResolvedValue({ data: [], error: null }),
      data: [],
      error: null,
    };
    mockSelect.mockReturnValueOnce({ eq: vi.fn(() => innerChain) });

    const result = await getActiveListings({
      filters: { category: "vehicle" },
    });

    expect(mockFrom).toHaveBeenCalledWith("listings");
    expect(Array.isArray(result)).toBe(true);
  });

  it("throws on supabase error", async () => {
    const eqChain: any = {
      order: vi.fn(() => ({ data: null, error: { message: "DB error" } })),
      eq: vi.fn(() => eqChain),
    };
    mockSelect.mockReturnValueOnce({ eq: vi.fn(() => eqChain) });

    await expect(getActiveListings()).rejects.toThrow(
      "Failed to fetch listings: DB error"
    );
  });
});

// =====================================================
// createListing
// =====================================================

describe("createListing", () => {
  it("creates a basic (non-vehicle) listing successfully", async () => {
    // insert -> select -> single: returns mockListing
    mockSingle.mockResolvedValueOnce({ data: mockListing, error: null });

    // getListingWithDetails: select listing -> eq -> single
    mockSingle.mockResolvedValueOnce({ data: mockListing, error: null });

    // enrichListing: listing_vehicle_details (skip, not vehicle)
    // listing_sales (active) -> eq -> eq -> single
    mockSingle.mockResolvedValueOnce({ data: null, error: null });

    // listing_locations -> eq -> order => data
    // without re-implementing the entire from mock per table.
    // The makeChain default for order() returns makeChain(), which is awaitable
    // as undefined. Just let it resolve naturally via the default chain.

    const result = await createListing(
      {
        title: "Camping Gear Bundle",
        description: "Full kit.",
        category: "gear",
        condition: "good",
        photos: [],
        status: "owned",
      },
      "user-123"
    );

    expect(mockFrom).toHaveBeenCalledWith("listings");
    expect(result).toBeDefined();
  });

  it("throws when insert fails", async () => {
    // Override insert to return an error
    mockInsert.mockReturnValueOnce({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({
          data: null,
          error: { message: "Permission denied" },
        }),
      })),
      error: null,
    });

    await expect(
      createListing(
        {
          title: "Test",
          description: "Test",
          category: "gear",
          condition: "good",
          photos: [],
        },
        "user-123"
      )
    ).rejects.toThrow("Failed to create listing: Permission denied");
  });
});

// =====================================================
// deleteListing
// =====================================================

describe("deleteListing", () => {
  it("soft-deletes a listing by setting status to deleted", async () => {
    mockUpdate.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValue({ data: null, error: null }),
    });

    await expect(deleteListing("listing-1")).resolves.toBeUndefined();

    expect(mockFrom).toHaveBeenCalledWith("listings");
    expect(mockUpdate).toHaveBeenCalledWith({ status: "deleted" });
  });

  it("throws on supabase error", async () => {
    mockUpdate.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValue({
        data: null,
        error: { message: "Delete failed" },
      }),
    });

    await expect(deleteListing("listing-1")).rejects.toThrow(
      "Failed to delete listing: Delete failed"
    );
  });
});

// =====================================================
// getMyListings
// =====================================================

describe("getMyListings", () => {
  it("returns listings for a user", async () => {
    const orderResult: any = { data: [mockListing], error: null };
    const neqChain: any = { order: vi.fn().mockReturnValue(orderResult) };
    const eqChain: any = { neq: vi.fn(() => neqChain) };
    mockSelect.mockReturnValueOnce({ eq: vi.fn(() => eqChain) });

    // enrichListing (activeSaleOnly=false): sale -> order -> limit -> single
    mockSingle.mockResolvedValueOnce({ data: null, error: null });
    // locations -> order => data
    // makeChain default: order() returns makeChain() which awaits to undefined — fine

    const result = await getMyListings("user-123");

    expect(mockFrom).toHaveBeenCalledWith("listings");
    expect(Array.isArray(result)).toBe(true);
  });

  it("throws on supabase error", async () => {
    const neqChain: any = {
      order: vi.fn().mockReturnValue({ data: null, error: { message: "Oops" } }),
    };
    const eqChain: any = { neq: vi.fn(() => neqChain) };
    mockSelect.mockReturnValueOnce({ eq: vi.fn(() => eqChain) });

    await expect(getMyListings("user-123")).rejects.toThrow(
      "Failed to fetch user listings: Oops"
    );
  });
});

// =====================================================
// publishListing
// =====================================================

describe("publishListing", () => {
  it("updates listing status to for_sale and upserts a sale", async () => {
    const eqFn = vi.fn().mockResolvedValue({ data: null, error: null });
    mockUpdate.mockReturnValueOnce({ eq: eqFn });
    mockUpsert.mockResolvedValueOnce({ data: null, error: null });

    await expect(
      publishListing("listing-1", { price: 5000, currency: "AUD" })
    ).resolves.toBeUndefined();

    expect(mockUpdate).toHaveBeenCalledWith({ status: "for_sale" });
  });
});

// =====================================================
// getListingStats
// =====================================================

describe("getListingStats", () => {
  it("returns stats aggregated from listing statuses", async () => {
    const mockListings = [
      { status: "owned" },
      { status: "owned" },
      { status: "for_sale" },
      { status: "sold" },
    ];
    mockSelect.mockReturnValueOnce({
      eq: vi.fn().mockResolvedValue({ data: mockListings, error: null }),
    });

    const stats = await getListingStats("user-123");

    expect(stats.total).toBe(4);
    expect(stats.owned).toBe(2);
    expect(stats.for_sale).toBe(1);
    expect(stats.sold).toBe(1);
    expect(stats.pending_transfer).toBe(0);
  });

  it("throws on supabase error", async () => {
    mockSelect.mockReturnValueOnce({
      eq: vi
        .fn()
        .mockResolvedValue({ data: null, error: { message: "Stats failed" } }),
    });

    await expect(getListingStats("user-123")).rejects.toThrow(
      "Failed to fetch listing stats: Stats failed"
    );
  });
});

// =====================================================
// getMyOffers
// =====================================================

describe("getMyOffers", () => {
  it("returns offers for a buyer", async () => {
    const mockOffer = {
      id: "offer-1",
      buyer_id: "user-123",
      offered_price: 4500,
      currency: "AUD",
      status: "pending",
    };
    const orderChain = { data: [mockOffer], error: null };
    mockSelect.mockReturnValueOnce({
      eq: vi.fn(() => ({ order: vi.fn().mockResolvedValue(orderChain) })),
    });

    const result = await getMyOffers("user-123");

    expect(mockFrom).toHaveBeenCalledWith("listing_offers");
    expect(Array.isArray(result)).toBe(true);
  });

  it("throws on supabase error", async () => {
    mockSelect.mockReturnValueOnce({
      eq: vi.fn(() => ({
        order: vi
          .fn()
          .mockResolvedValue({ data: null, error: { message: "Fetch error" } }),
      })),
    });

    await expect(getMyOffers("user-123")).rejects.toThrow(
      "Failed to fetch my offers: Fetch error"
    );
  });
});
