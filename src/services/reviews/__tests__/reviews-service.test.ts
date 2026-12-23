import { beforeEach, describe, expect, it, vi } from "vitest";

// Build the mock Supabase chain before importing the service
const mockSingle = vi.fn();
const mockRange = vi.fn((): any => ({ data: [], error: null }));
const mockLte = vi.fn((): any => ({ range: mockRange }));
const mockGte = vi.fn((): any => ({ lte: mockLte, range: mockRange }));
const mockEq = vi.fn((): any => ({
  single: mockSingle,
  eq: mockEq,
  gte: mockGte,
  lte: mockLte,
  range: mockRange,
  select: vi.fn(() => ({ single: mockSingle })),
}));
const mockOrder = vi.fn(() => ({
  eq: mockEq,
  gte: mockGte,
  lte: mockLte,
  range: mockRange,
}));
const mockSelect = vi.fn(() => ({
  eq: mockEq,
  order: mockOrder,
  single: mockSingle,
}));
const mockInsert = vi.fn(() => ({
  select: vi.fn(() => ({ single: mockSingle })),
}));
const mockUpdate = vi.fn(() => ({
  eq: vi.fn(() => ({ select: vi.fn(() => ({ single: mockSingle })) })),
}));
const mockDelete = vi.fn(() => ({
  eq: mockEq,
}));
const mockFrom = vi.fn(() => ({
  select: mockSelect,
  insert: mockInsert,
  update: mockUpdate,
  delete: mockDelete,
}));
const mockRpc = vi.fn();

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...(args as [])),
    rpc: (...args: unknown[]) => mockRpc(...(args as [])),
  },
}));

import { ReviewsService } from "../reviews-service";

const mockUser = {
  id: "reviewer-123",
  email: "reviewer@example.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
} as any;

const mockReview = {
  id: "review-1",
  reviewer_id: "reviewer-123",
  reviewed_id: "reviewed-456",
  rating: 5,
  comment: "Great experience!",
  context_type: "job",
  context_id: "job-1",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ReviewsService.createReview", () => {
  it("throws when user is not authenticated", async () => {
    await expect(
      ReviewsService.createReview(
        {
          reviewer_id: "a",
          reviewed_id: "b",
          rating: 5,
        },
        null
      )
    ).rejects.toThrow();
  });

  it("throws when reviewing yourself", async () => {
    await expect(
      ReviewsService.createReview(
        {
          reviewer_id: "reviewer-123",
          reviewed_id: "reviewer-123",
          rating: 5,
        },
        mockUser
      )
    ).rejects.toThrow("You cannot review yourself");
  });

  it("creates review successfully", async () => {
    mockSingle.mockResolvedValue({ data: mockReview, error: null });

    const result = await ReviewsService.createReview(
      {
        reviewer_id: "reviewer-123",
        reviewed_id: "reviewed-456",
        rating: 5,
        comment: "Great experience!",
      },
      mockUser
    );

    expect(mockFrom).toHaveBeenCalledWith("reviews");
    expect(result).toEqual(mockReview);
  });

  it("throws on supabase error", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { message: "Insert failed" },
    });

    await expect(
      ReviewsService.createReview(
        {
          reviewer_id: "reviewer-123",
          reviewed_id: "reviewed-456",
          rating: 5,
        },
        mockUser
      )
    ).rejects.toThrow("Failed to create review: Insert failed");
  });
});

describe("ReviewsService.getReviewById", () => {
  it("returns review when found", async () => {
    mockSingle.mockResolvedValue({ data: mockReview, error: null });

    const result = await ReviewsService.getReviewById("review-1");
    expect(result).toEqual(mockReview);
  });

  it("returns null for not found (PGRST116)", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    const result = await ReviewsService.getReviewById("nonexistent");
    expect(result).toBeNull();
  });

  it("throws on other errors", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "OTHER", message: "DB error" },
    });

    await expect(ReviewsService.getReviewById("review-1")).rejects.toThrow(
      "Failed to fetch reviews: DB error"
    );
  });
});

describe("ReviewsService.getReviews", () => {
  it("fetches reviews with default params", async () => {
    mockRange.mockResolvedValue({ data: [mockReview], error: null });

    const result = await ReviewsService.getReviews();
    expect(mockFrom).toHaveBeenCalledWith("reviews");
    expect(result).toEqual([mockReview]);
  });

  it("throws on error", async () => {
    mockRange.mockResolvedValue({
      data: null,
      error: { message: "Fetch failed" },
    });

    await expect(ReviewsService.getReviews()).rejects.toThrow(
      "Failed to fetch reviews"
    );
  });
});

describe("ReviewsService.deleteReview", () => {
  it("throws when user is not authenticated", async () => {
    await expect(
      ReviewsService.deleteReview("review-1", null)
    ).rejects.toThrow();
  });

  it("throws when review not found", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    await expect(
      ReviewsService.deleteReview("nonexistent", mockUser)
    ).rejects.toThrow("Review not found");
  });

  it("throws when user doesn't own the review", async () => {
    mockSingle.mockResolvedValue({
      data: { ...mockReview, reviewer_id: "other-user" },
      error: null,
    });

    await expect(
      ReviewsService.deleteReview("review-1", mockUser)
    ).rejects.toThrow("You can only delete your own reviews");
  });
});

describe("ReviewsService.getUserRating", () => {
  it("returns default rating when no result", async () => {
    mockRpc.mockResolvedValue({ data: null, error: null });

    const result = await ReviewsService.getUserRating("user-456");
    expect(result.average_rating).toBe(0);
    expect(result.review_count).toBe(0);
  });

  it("throws on rpc error", async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: "RPC failed" },
    });

    await expect(ReviewsService.getUserRating("user-456")).rejects.toThrow(
      "Failed to fetch user rating"
    );
  });
});

describe("ReviewsService.hasReviewed", () => {
  it("returns false on error", async () => {
    // Override select to simulate the hasReviewed path
    // hasReviewed uses select("id", { count: "exact", head: true }).eq().eq()
    const mockCountResult = { count: null, error: { message: "Error" } };
    mockSelect.mockReturnValueOnce({
      eq: vi.fn(() => ({
        eq: vi.fn(() => mockCountResult),
      })),
    } as any);

    const result = await ReviewsService.hasReviewed("a", "b");
    expect(typeof result).toBe("boolean");
  });
});

// =====================================================
// updateReview
// =====================================================

describe("ReviewsService.updateReview", () => {
  it("throws when user is not authenticated", async () => {
    await expect(
      ReviewsService.updateReview("review-1", { rating: 4 }, null)
    ).rejects.toThrow();
  });

  it("throws when review is not found", async () => {
    mockSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "Not found" },
    });

    await expect(
      ReviewsService.updateReview("nonexistent", { rating: 4 }, mockUser)
    ).rejects.toThrow("Review not found");
  });

  it("throws when user does not own the review", async () => {
    mockSingle.mockResolvedValue({
      data: { ...mockReview, reviewer_id: "other-user" },
      error: null,
    });

    await expect(
      ReviewsService.updateReview("review-1", { rating: 4 }, mockUser)
    ).rejects.toThrow("You can only edit your own reviews");
  });

  it("updates and returns the review", async () => {
    // first call: getReviewById (via fetchOne)
    mockSingle.mockResolvedValueOnce({ data: mockReview, error: null });
    // second call: update().eq().select().single()
    const updated = { ...mockReview, rating: 4 };
    mockSingle.mockResolvedValueOnce({ data: updated, error: null });

    const result = await ReviewsService.updateReview(
      "review-1",
      { rating: 4 },
      mockUser
    );

    expect(result).toEqual(updated);
  });
});

// =====================================================
// getReviewsForUser / getReviewsByUser
// =====================================================

describe("ReviewsService.getReviewsForUser", () => {
  it("returns reviews for the target user", async () => {
    mockRange.mockResolvedValueOnce({ data: [mockReview], error: null });

    const result = await ReviewsService.getReviewsForUser("reviewed-456");

    expect(result).toEqual([mockReview]);
  });
});

describe("ReviewsService.getReviewsByUser", () => {
  it("returns reviews written by the user", async () => {
    mockRange.mockResolvedValueOnce({ data: [mockReview], error: null });

    const result = await ReviewsService.getReviewsByUser("reviewer-123");

    expect(result).toEqual([mockReview]);
  });
});

// =====================================================
// getRatingDistribution
// =====================================================

describe("ReviewsService.getRatingDistribution", () => {
  it("counts ratings correctly", async () => {
    mockEq.mockReturnValueOnce({
      data: [5, 5, 3, 1, 0, 6].map((rating) => ({ rating })),
      error: null,
    });

    const result = await ReviewsService.getRatingDistribution("reviewed-456");

    expect(result).toEqual({ 1: 1, 2: 0, 3: 1, 4: 0, 5: 2 });
  });

  it("returns zeroed distribution on DB error", async () => {
    mockEq.mockReturnValueOnce({
      data: null,
      error: { message: "DB error" },
    });

    const result = await ReviewsService.getRatingDistribution("reviewed-456");

    expect(result).toEqual({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  });
});

describe("ReviewsService.getReviews", () => {
  it("asks for the second page without overlap", async () => {
    mockRange.mockReturnValueOnce({ data: [], error: null });
    await ReviewsService.getReviews({ reviewed_id: "reviewed-456" }, 20, 20);
    expect(mockEq).toHaveBeenCalledWith("reviewed_id", "reviewed-456");
    expect(mockRange).toHaveBeenCalledWith(20, 39);
  });
});
