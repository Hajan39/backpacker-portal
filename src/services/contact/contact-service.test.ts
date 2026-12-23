import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContactService } from "./contact-service";

const { insert, getUser, getSession } = vi.hoisted(() => ({
  insert: vi.fn(),
  getSession: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock("@/settings/supabase", () => ({
  supabase: {
    from: () => ({ insert }),
    auth: { getUser, getSession,
    },
  },
}));

const form = { name: "A", email: "a@b.co", subject: "S", message: "M" };

describe("ContactService.submitContactForm", () => {
  const fetchMock = vi.fn(async () => new Response("{}"));

  beforeEach(() => {
    fetchMock.mockClear();
    insert.mockReset();
    insert.mockResolvedValue({ error: null });
    vi.stubGlobal("fetch", fetchMock);
    getSession.mockResolvedValue({
      data: { session: { access_token: "token" } },
    });
  });

  it("stores a guest submission without status, user_id or email", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    getSession.mockResolvedValue({ data: { session: null } });
    await ContactService.submitContactForm(form);
    const row = insert.mock.calls[0][0];
    expect(row).not.toHaveProperty("status");
    expect(row).not.toHaveProperty("user_id");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(init.headers).not.toHaveProperty("Authorization");
  });

  it("notifies for a signed-in user with the access token", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    await ContactService.submitContactForm(form);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/send-email");
    expect(init.headers).toMatchObject({ Authorization: "Bearer token" });
    expect(insert.mock.calls[0][0].user_id).toBe("u1");
  });

  it("throws when the insert fails", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    insert.mockResolvedValue({ error: { message: "nope" } });
    await expect(ContactService.submitContactForm(form)).rejects.toThrow(
      "nope"
    );
  });
});
