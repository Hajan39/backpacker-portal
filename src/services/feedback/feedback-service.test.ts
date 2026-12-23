import { expect, it, vi } from "vitest";

const vote = (vote_type: string) => ({ vote_type });
vi.mock("@/settings/supabase", () => ({ supabase: {} }));

it("counts the stored votes of each feedback item", async () => {
  const rows = [
    {
      id: "a",
      feedback_votes: [vote("upvote"), vote("upvote"), vote("downvote")],
    },
    { id: "b", feedback_votes: [] },
  ];
  const query = {
    select: vi.fn(() => query),
    order: () => query,
    limit: async () => ({ data: rows, error: null }),
  };
  const { supabase } = await import("@/settings/supabase");
  Object.assign(supabase, { from: () => query });
  const { feedbackService } = await import("./feedback-service");
  expect(await feedbackService.getFeedbackList()).toEqual([
    { id: "a", upvotes: 2, downvotes: 1 },
    { id: "b", upvotes: 0, downvotes: 0 },
  ]);
});
