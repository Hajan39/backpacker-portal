import { beforeEach, describe, expect, it, vi } from "vitest";
import { subscribeToNewsletter } from "./newsletter-service";

const { rpc, insert } = vi.hoisted(() => ({ rpc: vi.fn(), insert: vi.fn() }));

vi.mock("@/settings/supabase", () => ({
  supabase: {
    rpc,
    from: () => ({ insert }),
    auth: { getUser: async () => ({ data: { user: null } }) },
  },
}));

describe("subscribeToNewsletter", () => {
  beforeEach(() => {
    rpc.mockReset();
    insert.mockReset();
  });

  it.each([
    ["subscribed", "subscribed"],
    ["resubscribed", "subscribed"],
    ["already", "already"],
  ])("maps %s to %s", async (data, expected) => {
    rpc.mockResolvedValue({ data, error: null });
    expect(await subscribeToNewsletter(" A@B.co ")).toBe(expected);
    expect(rpc).toHaveBeenCalledWith("subscribe_newsletter", {
      p_email: "a@b.co",
      p_source: "footer",
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it("inserts directly when the function is missing", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST202" } });
    insert.mockResolvedValue({ error: { code: "23505" } });
    expect(await subscribeToNewsletter("a@b.co")).toBe("already");
  });

  it("reports other errors", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "22023" } });
    expect(await subscribeToNewsletter("bad")).toBe("error");
    expect(insert).not.toHaveBeenCalled();
  });

  it("sends the chosen filters as strings", async () => {
    rpc.mockResolvedValue({ data: "subscribed", error: null });
    await subscribeToNewsletter("a@b.co", "jobs-search", {
      q: "barista",
      country: "AU",
      category: undefined,
      perks: ["accommodation", "ski"],
    });
    expect(rpc).toHaveBeenCalledWith("subscribe_newsletter", {
      p_email: "a@b.co",
      p_source: "jobs-search",
      p_filters: { q: "barista", country: "AU", perks: "accommodation,ski" },
    });
  });

  it("falls back to two arguments and says the filters were dropped", async () => {
    rpc
      .mockResolvedValueOnce({ data: null, error: { code: "PGRST202" } })
      .mockResolvedValueOnce({ data: "subscribed", error: null });

    expect(
      await subscribeToNewsletter("a@b.co", "jobs-search", { country: "AU" })
    ).toBe("subscribed_unfiltered");
    expect(rpc).toHaveBeenLastCalledWith("subscribe_newsletter", {
      p_email: "a@b.co",
      p_source: "jobs-search",
    });
  });
});
