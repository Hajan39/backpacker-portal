import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

// Build the mock Supabase chain before importing the service.
// The listings service has a deep call chain; keep the shared mocks
// flexible enough to handle all paths.
const mockSingle = vi.fn();
const mockMaybeSingle = vi.fn();

// Forward declarations so callbacks can reference each other
let mockFrom: Mock<(...args: unknown[]) => unknown>;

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
const mockGetUser = vi.fn();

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
    auth: {
      getUser: (...args: unknown[]) => mockGetUser(...(args as [])),
    },
  },
}));

import {
  acceptOffer,
  cancelTransfer,
  completeTransfer,
  confirmTransferAsBuyer,
  confirmTransferAsSeller,
  createListing,
  createOffer,
  deleteListing,
  getActiveListings,
  getListingById,
  getListingOffers,
  getListingStats,
  getMyListings,
  getMyOffers,
  getMyTransfers,
  getTransfer,
  publishListing,
  rejectOffer,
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
  // clearAllMocks keeps queued *Once results, so reset the terminals fully.
  mockSingle.mockReset();
  mockMaybeSingle.mockReset();
  // Default session: the owner of mockListing. Tests that exercise the
  // authorization guards override this per-case.
  mockGetUser.mockResolvedValue({
    data: { user: { id: "user-123" } },
    error: null,
  });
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
  it("inserts a sale when there is no active one", async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    await publishListing("listing-1", { price: 5000, currency: "AUD" });

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ listing_id: "listing-1", price: 5000 })
    );
    expect(mockUpdate).toHaveBeenCalledWith({ status: "for_sale" });
  });

  it("updates the existing active sale", async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: { id: "sale-1" },
      error: null,
    });

    await publishListing("listing-1", { price: 6000 });

    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ price: 6000, status: "active" })
    );
  });

  it("throws and leaves the listing alone when the sale cannot be saved", async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });
    mockInsert.mockReturnValueOnce({
      select: vi.fn(),
      error: { message: "nope" },
    } as never);

    await expect(
      publishListing("listing-1", { price: 5000 })
    ).rejects.toThrow("Failed to publish listing: nope");
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

// =====================================================
// client-side filters + pagination
// =====================================================

describe("getActiveListings with client-side filters", () => {
  const row = (id: number, price: number) => ({
    ...mockListing,
    id: `listing-${id}`,
    status: "for_sale",
    listing_sales: [{ id: `sale-${id}`, price, status: "active" }],
    listing_locations: [],
    listing_vehicle_details: null,
  });

  it("keeps scanning until the page is filled with matches", async () => {
    // First full batch holds a single match, the second one the rest.
    const first = Array.from({ length: 200 }, (_, i) =>
      row(i, i === 0 ? 100 : 1)
    );
    const second = [row(200, 100), row(201, 100), row(202, 1)];
    const range = vi
      .fn()
      .mockResolvedValueOnce({ data: first, error: null })
      .mockResolvedValueOnce({ data: second, error: null });
    const chain: any = {
      eq: vi.fn(() => chain),
      order: vi.fn(() => chain),
      range,
    };
    mockSelect.mockImplementation(() => chain);

    const result = await getActiveListings({
      filters: { min_price: 50 },
      pagination: { limit: 3, offset: 0 },
    });

    expect(result.map((l) => l.id)).toEqual([
      "listing-0",
      "listing-200",
      "listing-201",
    ]);
    expect(range).toHaveBeenNthCalledWith(2, 200, 399);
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

// Helper: set the authenticated session user for a test.
function setSession(id: string) {
  mockGetUser.mockResolvedValue({ data: { user: { id } }, error: null });
}

const mockTransfer = {
  id: "transfer-1",
  listing_id: "listing-1",
  offer_id: "offer-1",
  buyer_id: "buyer-1",
  seller_id: "seller-1",
  buyer_confirmed: false,
  seller_confirmed: false,
  status: "pending",
};

// =====================================================
// IDOR guards on user-scoped reads
// =====================================================

describe("authorization: user-scoped reads", () => {
  it("getMyOffers rejects reading another user's offers", async () => {
    setSession("user-123");
    await expect(getMyOffers("someone-else")).rejects.toThrow(
      "You can only view your own offers"
    );
  });

  it("getMyListings rejects reading another user's listings", async () => {
    setSession("user-123");
    await expect(getMyListings("someone-else")).rejects.toThrow(
      "You can only view your own listings"
    );
  });

  it("getListingStats rejects reading another user's stats", async () => {
    setSession("user-123");
    await expect(getListingStats("someone-else")).rejects.toThrow(
      "You can only view your own listing stats"
    );
  });

  it("getMyTransfers rejects reading another user's transfers", async () => {
    setSession("user-123");
    await expect(getMyTransfers("someone-else")).rejects.toThrow(
      "You can only view your own transfers"
    );
  });
});

// =====================================================
// createOffer
// =====================================================

describe("createOffer", () => {
  it("rejects making an offer as another user", async () => {
    setSession("buyer-1");
    await expect(
      createOffer("listing-1", "someone-else", 100, "CZK")
    ).rejects.toThrow("You can only make offers as yourself");
  });

  it("rejects making an offer on your own listing", async () => {
    setSession("buyer-1");
    // listing owner === session
    mockSingle.mockResolvedValueOnce({
      data: { owner_id: "buyer-1" },
      error: null,
    });
    await expect(
      createOffer("listing-1", "buyer-1", 100, "CZK")
    ).rejects.toThrow("You cannot make an offer on your own listing");
  });

  it("creates the offer with buyer_id taken from the session", async () => {
    setSession("buyer-1");
    mockSingle
      .mockResolvedValueOnce({ data: { owner_id: "seller-1" }, error: null }) // listing owner
      .mockResolvedValueOnce({ data: { id: "offer-1" }, error: null }); // inserted offer

    await createOffer("listing-1", "buyer-1", 100, "CZK");

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ buyer_id: "buyer-1", listing_id: "listing-1" })
    );
  });
});

// =====================================================
// acceptOffer / rejectOffer (seller-only)
// =====================================================

describe("acceptOffer", () => {
  it("sends the price the member saw and lets the database decide", async () => {
    mockRpc.mockResolvedValueOnce({ data: "transfer-1", error: null });
    await acceptOffer("offer-1", 90, "EUR");
    expect(mockRpc).toHaveBeenCalledWith("accept_offer", {
      p_offer_id: "offer-1",
      p_price: 90,
      p_currency: "EUR",
    });
  });

  it("reports a refusal", async () => {
    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { message: "The price has changed in the meantime" },
    });
    await expect(acceptOffer("offer-1", 90, "EUR")).rejects.toThrow(
      "The price has changed in the meantime"
    );
  });
});

describe("rejectOffer", () => {
  it("rejects when the caller is not the listing owner", async () => {
    setSession("not-the-seller");
    mockSingle.mockResolvedValueOnce({
      data: { listing: { owner_id: "seller-1" } },
      error: null,
    });

    await expect(rejectOffer("offer-1")).rejects.toThrow(
      "You do not have permission to access this offer"
    );
  });
});

// =====================================================
// getTransfer (participant-only read)
// =====================================================

describe("getTransfer", () => {
  it("rejects a non-participant reading a transfer", async () => {
    setSession("stranger");
    mockSingle.mockResolvedValueOnce({ data: mockTransfer, error: null });

    await expect(getTransfer("transfer-1")).rejects.toThrow(
      "You do not have permission to access this transfer"
    );
  });

  it("allows a participant to read a transfer", async () => {
    setSession("buyer-1");
    mockSingle.mockResolvedValueOnce({ data: mockTransfer, error: null });

    const transfer = await getTransfer("transfer-1");
    expect(transfer?.id).toBe("transfer-1");
  });
});

// =====================================================
// confirmTransfer — the core ownership-hijack guard
// =====================================================

describe("confirmTransferAsBuyer", () => {
  it("rejects a seller trying to fake the buyer's confirmation", async () => {
    setSession("seller-1"); // the seller, not the buyer
    mockSingle.mockResolvedValueOnce({ data: mockTransfer, error: null });

    await expect(confirmTransferAsBuyer("transfer-1")).rejects.toThrow(
      "Only the buyer can confirm as the buyer"
    );
  });

  it("completes the transfer when the buyer confirms and the seller already did", async () => {
    setSession("buyer-1");
    // confirmTransferAsBuyer -> getTransfer
    mockSingle.mockResolvedValueOnce({
      data: { ...mockTransfer, seller_confirmed: true },
      error: null,
    });
    // completeTransfer -> getTransfer (both now confirmed)
    mockSingle.mockResolvedValueOnce({
      data: { ...mockTransfer, buyer_confirmed: true, seller_confirmed: true },
      error: null,
    });

    await confirmTransferAsBuyer("transfer-1");

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "completed" })
    );
    // Ownership is moved by the database, never by the client.
    expect(mockUpdate).not.toHaveBeenCalledWith(
      expect.objectContaining({ owner_id: expect.anything() })
    );
  });
});

describe("confirmTransferAsSeller", () => {
  it("rejects a buyer trying to fake the seller's confirmation", async () => {
    setSession("buyer-1"); // the buyer, not the seller
    mockSingle.mockResolvedValueOnce({ data: mockTransfer, error: null });

    await expect(confirmTransferAsSeller("transfer-1")).rejects.toThrow(
      "Only the seller can confirm as the seller"
    );
  });
});

// =====================================================
// completeTransfer / cancelTransfer
// =====================================================

describe("completeTransfer", () => {
  it("refuses to complete unless both parties confirmed", async () => {
    setSession("buyer-1");
    mockSingle.mockResolvedValueOnce({
      data: { ...mockTransfer, buyer_confirmed: true, seller_confirmed: false },
      error: null,
    });

    await expect(completeTransfer("transfer-1")).rejects.toThrow(
      "Both parties must confirm before completing transfer"
    );
  });
});

describe("cancelTransfer", () => {
  it("cancels and leaves the listing to the database", async () => {
    setSession("seller-1");
    mockSingle.mockResolvedValueOnce({ data: mockTransfer, error: null });

    await cancelTransfer("transfer-1");

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "cancelled" })
    );
  });

  it("rejects a non-participant", async () => {
    setSession("stranger");
    mockSingle.mockResolvedValueOnce({ data: mockTransfer, error: null });

    await expect(cancelTransfer("transfer-1")).rejects.toThrow(
      "You do not have permission to access this transfer"
    );
  });
});

// =====================================================
// getListingOffers (owner-only read)
// =====================================================

describe("getListingOffers", () => {
  it("rejects when the caller is not the listing owner", async () => {
    setSession("not-the-owner");
    mockSingle.mockResolvedValueOnce({
      data: { owner_id: "seller-1" },
      error: null,
    });

    await expect(getListingOffers("listing-1")).rejects.toThrow(
      "You do not have permission to access this listing's offers"
    );
  });
});
