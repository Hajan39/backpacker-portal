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
});
