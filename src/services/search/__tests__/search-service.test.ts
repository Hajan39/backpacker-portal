import { beforeEach, describe, expect, it, vi } from "vitest";

const mockEq = vi.fn();
const mockOr = vi.fn();
const mockLimit = vi.fn();

const chain = {
  select: () => chain,
  eq: (...args: unknown[]) => {
    mockEq(...args);
    return chain;
  },
  or: (...args: unknown[]) => {
    mockOr(...args);
    return chain;
  },
  order: () => chain,
  limit: () => mockLimit(),
};

vi.mock("@/settings/supabase", () => ({
  supabase: { from: () => chain },
}));

import { globalSearch } from "../search-service";

beforeEach(() => {
  vi.clearAllMocks();
  mockLimit.mockReset();
  mockLimit.mockResolvedValue({ data: [], error: null });
});

describe("globalSearch", () => {
  it("looks for listings that are for sale", async () => {
    await globalSearch("van");

    expect(mockEq).toHaveBeenCalledWith("status", "for_sale");
  });

  it("searches listed jobs only", async () => {
    await globalSearch("barista");

    expect(mockEq).toHaveBeenCalledWith("listed", true);
  });

  it("strips filter syntax from the search term", async () => {
    await globalSearch("van, (camper)");

    expect(mockOr).toHaveBeenCalledWith(
      "title.ilike.%van   camper%,description.ilike.%van   camper%"
    );
  });

  it("throws when a query fails", async () => {
    mockLimit.mockResolvedValueOnce({ data: null, error: { message: "boom" } });

    await expect(globalSearch("van")).rejects.toThrow("Search failed: boom");
  });
});
