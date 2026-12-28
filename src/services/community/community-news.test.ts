import { expect, it, vi } from "vitest";

vi.mock("@/settings/supabase", () => ({ supabase: {} }));

import { type CommunityPost, pickNews } from "./community-news";

const post = (day: number): CommunityPost => ({
  id: String(day),
  kind: "story",
  text: "Three weeks in Tasmania",
  createdAt: `2026-12-0${day}T10:00:00Z`,
  href: "/travel-logs/1",
});

it("shows nothing until there are three posts", () => {
  expect(pickNews([])).toEqual([]);
  expect(pickNews([post(1), post(2)])).toEqual([]);
});

it("puts the newest first and leaves out the oldest", () => {
  const ids = pickNews([1, 5, 2, 4, 3].map(post)).map(({ id }) => id);
  expect(ids).toEqual(["5", "4", "3", "2"]);
});
