import type { User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const single = vi.fn();
const limit = vi.fn();
const eq = vi.fn(() => ({ order: () => ({ limit }) }));
const insert = vi.fn((_row: object) => ({ select: () => ({ single }) }));
vi.mock("@/settings/supabase", () => ({
  supabase: { from: () => ({ insert, select: () => ({ eq }) }) },
}));

import { ReviewsService } from "../reviews-service";

const user = { id: "me" } as User;
const review = {
  reviewer_id: "me",
  reviewed_id: "other",
  rating: 5,
  context_type: "RENTAL",
  context_id: "loan",
} as const;

beforeEach(() => vi.clearAllMocks());

describe("ReviewsService", () => {
  it("sends the rating with the deal it belongs to", async () => {
    single.mockResolvedValue({ data: { id: "1" }, error: null });
    await ReviewsService.createReview(review, user);
    expect(insert).toHaveBeenCalledWith({ ...review, comment: null });
  });

  it("asks for an account and for somebody else", async () => {
    await expect(ReviewsService.createReview(review, null)).rejects.toThrow();
    await expect(
      ReviewsService.createReview({ ...review, reviewed_id: "me" }, user)
    ).rejects.toThrow("You cannot review yourself");
    expect(insert).not.toHaveBeenCalled();
  });

  it("passes on what the database refuses", async () => {
    single.mockResolvedValue({ data: null, error: { message: "no deal" } });
    await expect(ReviewsService.createReview(review, user)).rejects.toThrow(
      "no deal"
    );
    limit.mockResolvedValue({ data: null, error: { message: "down" } });
    await expect(ReviewsService.getReviewsByUser("me")).rejects.toThrow("down");
  });

  it("lists what the member wrote", async () => {
    limit.mockResolvedValue({ data: [{ id: "1" }], error: null });
    expect(await ReviewsService.getReviewsByUser("me", 5)).toEqual([
      { id: "1" },
    ]);
    expect(eq).toHaveBeenCalledWith("reviewer_id", "me");
    expect(limit).toHaveBeenCalledWith(5);
  });
});
