import { beforeEach, describe, expect, it, vi } from "vitest";
import { subscribeToNewsletter } from "./newsletter-service";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
const fetchMock = vi.fn();

vi.mock("@/settings/supabase", () => ({
  supabase: { rpc },
}));

describe("subscribeToNewsletter", () => {
  beforeEach(() => {
    rpc.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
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
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks for the confirmation e-mail", async () => {
    rpc.mockResolvedValue({ data: "confirm", error: null });
    fetchMock.mockResolvedValue({ ok: true });
    expect(await subscribeToNewsletter("a@b.co")).toBe("confirm");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/newsletter");

    fetchMock.mockResolvedValue({ ok: false });
    expect(await subscribeToNewsletter("a@b.co")).toBe("error");
  });

  it("reports other errors", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "22023" } });
    expect(await subscribeToNewsletter("bad")).toBe("error");
    expect(fetchMock).not.toHaveBeenCalled();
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
});
